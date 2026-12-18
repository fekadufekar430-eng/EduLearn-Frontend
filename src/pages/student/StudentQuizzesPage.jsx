import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  HelpCircle,
  RefreshCw,
  Award,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';
import { formatDateTime } from '../../utils/formatters';
import { Button, Badge, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import { TableSkeleton, SkeletonLine } from '../../components/common/Skeleton';

function resolveAttemptStatus(attempt) {
  if (attempt.status === 'in_progress') return { status: 'in_progress', label: 'In Progress' };
  if (attempt.status === 'submitted') return { status: 'submitted', label: 'Pending Grading' };
  if (attempt.status === 'expired') return { status: 'expired', label: 'Expired' };
  if (attempt.passed === 1 || attempt.passed === true) return { status: 'passed', label: 'Passed' };
  return { status: 'failed', label: 'Not Passed' };
}

export default function StudentQuizzesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isStaff =
    user?.role === 'admin' ||
    user?.role === 'instructor' ||
    user?.role_key === 'administrator' ||
    user?.role_key === 'instructor';

  const [activeTab, setActiveTab] = useState('available'); // 'available' | 'results'
  const [courseFilter, setCourseFilter] = useState('all');
  const [quizzes, setQuizzes] = useState([]);
  const [attemptsHistory, setAttemptsHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadQuizzesData = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        let courseRefs = [];

        if (isStaff) {
          const res = await api.get('/courses/mine', { params: { limit: 100 } });
          const items = Array.isArray(res.data?.data?.items) ? res.data.data.items : [];
          courseRefs = items.map((c) => ({ course_id: c.course_id, course_title: c.title }));
        } else {
          const res = await api.get('/learning/enrollments/me');
          const enrollments = Array.isArray(res.data?.data) ? res.data.data : [];
          courseRefs = enrollments.map((e) => ({
            course_id: e.course_id,
            course_title: e.course_title,
          }));
        }

        const uniqueCourses = Array.from(new Map(courseRefs.map((c) => [c.course_id, c])).values());

        const courseDetails = await Promise.all(
          uniqueCourses.map(async (c) => {
            try {
              const detailRes = await api.get(`/courses/${c.course_id}`);
              return detailRes.data?.data || null;
            } catch {
              return null;
            }
          })
        );

        const collectedQuizzes = [];
        courseDetails.forEach((detail) => {
          if (!detail || !Array.isArray(detail.quizzes)) return;
          detail.quizzes.forEach((qz) => {
            if (!isStaff && qz.status !== 'published') return;
            collectedQuizzes.push({
              ...qz,
              course_id: detail.course_id,
              course_title: detail.title,
            });
          });
        });

        if (isStaff) {
          setQuizzes(collectedQuizzes);
          setAttemptsHistory([]);
          return;
        }

        const attemptBatches = await Promise.all(
          collectedQuizzes.map(async (qz) => {
            try {
              const attRes = await api.get(`/quizzes/${qz.quiz_id}/attempts/me`);
              const list = Array.isArray(attRes.data?.data) ? attRes.data.data : [];
              return list.map((att) => ({
                ...att,
                course_id: qz.course_id,
                quiz_title: qz.title,
                course_title: qz.course_title,
                passing_percentage: qz.passing_percentage,
              }));
            } catch {
              return [];
            }
          })
        );

        const allAttempts = attemptBatches
          .flat()
          .sort(
            (a, b) =>
              new Date(b.submitted_at || b.started_at || 0) -
              new Date(a.submitted_at || a.started_at || 0)
          );

        const quizzesWithMeta = collectedQuizzes.map((qz) => {
          const qAttempts = allAttempts.filter((a) => Number(a.quiz_id) === Number(qz.quiz_id));
          const inProgress = qAttempts.find((a) => a.status === 'in_progress') || null;
          const gradedScores = qAttempts
            .filter((a) => a.percentage !== null && a.percentage !== undefined)
            .map((a) => Number(a.percentage));
          const bestScore = gradedScores.length > 0 ? Math.max(...gradedScores) : null;
          const hasPassed = qAttempts.some((a) => a.passed === 1 || a.passed === true);

          return {
            ...qz,
            attemptsCount: qAttempts.length,
            inProgressAttempt: inProgress,
            bestScore,
            hasPassed,
          };
        });

        setQuizzes(quizzesWithMeta);
        setAttemptsHistory(allAttempts);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load quizzes.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isStaff, toast]
  );

  useEffect(() => {
    loadQuizzesData();
  }, [loadQuizzesData]);

  // Courses represented in available quizzes (for course filter dropdown)
  const courseOptions = useMemo(() => {
    const map = new Map();
    quizzes.forEach((qz) => {
      if (qz.course_id && qz.course_title) {
        map.set(String(qz.course_id), qz.course_title);
      }
    });
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [quizzes]);

  const filteredQuizzes = useMemo(() => {
    if (courseFilter === 'all') return quizzes;
    return quizzes.filter((qz) => String(qz.course_id) === String(courseFilter));
  }, [quizzes, courseFilter]);

  const filteredAttempts = useMemo(() => {
    if (courseFilter === 'all') return attemptsHistory;
    return attemptsHistory.filter((att) => String(att.course_id) === String(courseFilter));
  }, [attemptsHistory, courseFilter]);

  const passedCount = useMemo(
    () => filteredAttempts.filter((a) => a.passed === 1 || a.passed === true).length,
    [filteredAttempts]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Quizzes"
        description={
          isStaff
            ? 'Preview published and draft quizzes across platform courses.'
            : 'Take course quizzes, check passing requirements, and review your attempt history.'
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            disabled={refreshing}
            onClick={() => loadQuizzesData({ silent: true })}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </Button>
        }
      />

      {/* Unified Filter Toolbar */}
      {(!isStaff || courseOptions.length > 1) && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
          {!isStaff ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('available')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  activeTab === 'available'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>Available</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    activeTab === 'available'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {filteredQuizzes.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('results')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  activeTab === 'results'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>Results</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    activeTab === 'results'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {filteredAttempts.length}
                </span>
              </button>
            </div>
          ) : (
            <span className="text-xs font-medium text-slate-500">
              {filteredQuizzes.length} quiz{filteredQuizzes.length === 1 ? '' : 'zes'} available
            </span>
          )}

          {courseOptions.length > 1 && (
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter quizzes by course"
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-600 focus:bg-white"
            >
              <option value="all">All Courses ({courseOptions.length})</option>
              {courseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {loading ? (
        activeTab === 'results' ? (
          <TableSkeleton rows={5} cols={6} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5"
              >
                <SkeletonLine className="h-4 w-3/4" />
                <SkeletonLine className="h-3 w-1/2" />
                <SkeletonLine className="h-8 w-full" />
              </div>
            ))}
          </div>
        )
      ) : (
        <>
          {/* Available Quizzes */}
          {(activeTab === 'available' || isStaff) && (
            <section>
              {filteredQuizzes.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No quizzes available"
                  description={
                    courseFilter !== 'all'
                      ? 'No quizzes found for the selected course.'
                      : 'Enroll in a course with published quizzes to start testing your knowledge.'
                  }
                  action={
                    courseFilter !== 'all' ? (
                      <Button variant="secondary" size="sm" onClick={() => setCourseFilter('all')}>
                        Show all courses
                      </Button>
                    ) : (
                      <Link to="/courses">
                        <Button size="sm">Browse Catalog</Button>
                      </Link>
                    )
                  }
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredQuizzes.map((quiz) => {
                    const questionCount = Number(quiz.question_count ?? 0);
                    const passPct = Number(quiz.passing_percentage || 60);
                    const hasFailedAttempts =
                      !isStaff && !quiz.hasPassed && !quiz.inProgressAttempt && quiz.bestScore !== null;
                    const maxAttemptsReached =
                      !isStaff &&
                      quiz.max_attempts !== null &&
                      quiz.max_attempts !== undefined &&
                      !quiz.inProgressAttempt &&
                      quiz.attemptsCount >= Number(quiz.max_attempts);

                    return (
                      <article
                        key={quiz.quiz_id}
                        className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 transition-all hover:border-slate-300 hover:shadow-xs"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                              {quiz.is_final_assessment ? (
                                <Award className="h-4 w-4 text-brand-600" />
                              ) : (
                                <HelpCircle className="h-4 w-4" />
                              )}
                            </div>
                            <div className="flex flex-wrap justify-end gap-1">
                              {Boolean(quiz.is_final_assessment) && (
                                <Badge color="blue">Final</Badge>
                              )}
                              {isStaff ? (
                                <StatusBadge status={quiz.status} />
                              ) : quiz.hasPassed ? (
                                <StatusBadge status="passed" />
                              ) : quiz.inProgressAttempt ? (
                                <StatusBadge status="in_progress" />
                              ) : hasFailedAttempts ? (
                                <StatusBadge status="failed" label="Not Passed" />
                              ) : null}
                            </div>
                          </div>

                          <h3 className="mt-3.5 text-sm font-semibold text-slate-900">
                            {quiz.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500">{quiz.course_title}</p>

                          <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-3 text-[11px] text-slate-500 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <HelpCircle className="h-3 w-3 text-slate-400" />
                              {questionCount} {questionCount === 1 ? 'question' : 'questions'}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-slate-400" />
                              {quiz.time_limit_minutes ? `${quiz.time_limit_minutes} min` : 'Untimed'}
                            </span>
                            <span>Pass {passPct}%</span>
                          </div>

                          {!isStaff && quiz.bestScore !== null && (
                            <p
                              className={`mt-2.5 text-xs font-medium tabular-nums ${
                                quiz.hasPassed ? 'text-emerald-700' : 'text-amber-700'
                              }`}
                            >
                              Best: {quiz.bestScore}%{' '}
                              {!quiz.hasPassed && (
                                <span className="font-normal text-slate-500">
                                  (needs {passPct}%)
                                </span>
                              )}{' '}
                              · {quiz.attemptsCount}{' '}
                              {quiz.attemptsCount === 1 ? 'attempt' : 'attempts'}
                            </p>
                          )}
                        </div>

                        <Link to={`/quiz/${quiz.quiz_id}`} className="mt-4 block">
                          <Button
                            variant={maxAttemptsReached ? 'secondary' : 'primary'}
                            size="sm"
                            className="w-full"
                          >
                            {isStaff
                              ? 'Preview Quiz'
                              : quiz.inProgressAttempt
                                ? 'Resume Quiz'
                                : maxAttemptsReached
                                  ? 'View Attempts'
                                  : quiz.attemptsCount > 0
                                    ? 'Retake Quiz'
                                    : 'Start Quiz'}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Results Tab */}
          {!isStaff && activeTab === 'results' && (
            <section className="space-y-3">
              {filteredAttempts.length === 0 ? (
                <EmptyState
                  icon={ClipboardList}
                  title="No attempts yet"
                  description="Completed quiz attempts and scores will appear here."
                  action={
                    <Button variant="secondary" size="sm" onClick={() => setActiveTab('available')}>
                      View Available Quizzes
                    </Button>
                  }
                />
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 text-xs text-slate-500 tabular-nums">
                    <span>
                      {passedCount} passed · {filteredAttempts.length}{' '}
                      {filteredAttempts.length === 1 ? 'attempt' : 'attempts'}
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Quiz</th>
                          <th className="px-4 py-3">Attempt</th>
                          <th className="px-4 py-3">Score</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-5 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredAttempts.map((attempt) => {
                          const meta = resolveAttemptStatus(attempt);
                          return (
                            <tr
                              key={attempt.attempt_id}
                              className="transition-colors hover:bg-slate-50/70"
                            >
                              <td className="px-5 py-3.5">
                                <p className="font-semibold text-slate-900">{attempt.quiz_title}</p>
                                <p className="text-[11px] text-slate-500">{attempt.course_title}</p>
                              </td>
                              <td className="px-4 py-3.5 text-slate-600 tabular-nums">
                                #{attempt.attempt_number}
                              </td>
                              <td className="px-4 py-3.5 font-semibold text-slate-900 tabular-nums">
                                {attempt.percentage !== null && attempt.percentage !== undefined
                                  ? `${Number(attempt.percentage)}%`
                                  : attempt.status === 'submitted'
                                    ? `${Number(attempt.score || 0)}/${Number(attempt.max_score || 0)} pts`
                                    : '—'}
                              </td>
                              <td className="px-4 py-3.5">
                                <StatusBadge status={meta.status} label={meta.label} />
                              </td>
                              <td className="whitespace-nowrap px-4 py-3.5 text-slate-500 tabular-nums">
                                {formatDateTime(attempt.submitted_at || attempt.started_at)}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <Link
                                  to={`/quiz/${attempt.quiz_id}`}
                                  className="font-medium text-brand-600 hover:underline"
                                >
                                  {attempt.status === 'in_progress' ? 'Resume' : 'Open'}
                                </Link>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}