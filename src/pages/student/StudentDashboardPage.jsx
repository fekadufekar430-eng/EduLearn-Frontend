import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  TrendingUp,
  Award,
  CheckCircle2,
  ArrowRight,
  ClipboardCheck,
  RefreshCw,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { StatCard, Badge, Button, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import { StatCardSkeleton, SkeletonLine } from '../../components/common/Skeleton';
import AiTutorDrawer from '../../components/ai/AiTutorDrawer';

function getCourseStage(item) {
  const pct = Math.min(100, Math.round(Number(item.progress_percent || 0)));
  if (item.status === 'completed' || pct >= 100) {
    return { key: 'completed', pct: 100, label: 'Completed', cta: 'Review', order: 2 };
  }
  if (pct > 0 || item.last_lesson_id) {
    return { key: 'in_progress', pct, label: 'In Progress', cta: 'Resume', order: 0 };
  }
  return { key: 'not_started', pct: 0, label: 'Not Started', cta: 'Start', order: 1 };
}

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await api.get('/learning/dashboard');
        setDashboard(res.data?.data || null);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load learning dashboard.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = dashboard?.stats || {
    enrolled_courses: 0,
    completed_courses: 0,
    average_progress: 0,
    quiz_attempts: 0,
    quizzes_passed: 0,
  };

  const continueList = useMemo(() => {
    const raw = Array.isArray(dashboard?.continue_learning) ? dashboard.continue_learning : [];
    // Prioritize In Progress -> Not Started -> Completed
    return [...raw].sort((a, b) => getCourseStage(a).order - getCourseStage(b).order);
  }, [dashboard]);

  const certificates = useMemo(
    () => (Array.isArray(dashboard?.certificates) ? dashboard.certificates : []),
    [dashboard]
  );

  // Map course_id -> title so certificates always display a human-readable course name
  const courseTitleById = useMemo(() => {
    const map = new Map();
    continueList.forEach((item) => {
      if (item.course_id && item.course_title) {
        map.set(Number(item.course_id), item.course_title);
      }
    });
    return map;
  }, [continueList]);

  const primaryCourse = continueList[0] || null;
  const primaryStage = primaryCourse ? getCourseStage(primaryCourse) : null;
  const primaryLink = primaryCourse
    ? primaryCourse.last_lesson_id
      ? `/learn/${primaryCourse.course_id}/lesson/${primaryCourse.last_lesson_id}`
      : `/courses/${primaryCourse.course_id}`
    : '/courses';

  const primaryCtaLabel = !primaryCourse
    ? 'Browse Catalog'
    : primaryStage.key === 'completed'
      ? 'Review Course'
      : primaryStage.key === 'not_started'
        ? 'Start Learning'
        : 'Continue Learning';

  const enrolledCount = Number(stats.enrolled_courses || 0);
  const completedCount = Number(stats.completed_courses || 0);
  const inProgressCount = Math.max(0, enrolledCount - completedCount);
  const overallProgress = Math.min(100, Math.round(Number(stats.average_progress || 0)));
  const quizAttempts = Number(stats.quiz_attempts || 0);
  const quizzesPassed = Number(stats.quizzes_passed || 0);
  const passRate = quizAttempts > 0 ? Math.round((quizzesPassed / quizAttempts) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          isAdmin
            ? 'Student Overview'
            : `Welcome back${user?.name ? `, ${user.name.split(' ')[0]}` : ''}`
        }
        description={
          isAdmin
            ? 'Previewing the learner dashboard experience with your administrator account.'
            : 'Pick up where you left off, track quiz results, and manage your earned certificates.'
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadDashboard({ silent: true })}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>

            <Button variant="secondary" size="sm" onClick={() => setAiOpen(true)}>
              <Sparkles className="h-3.5 w-3.5 text-brand-600" /> AI Guide
            </Button>

            <Link to={primaryLink}>
              <Button size="sm">
                <span>{primaryCtaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </>
        }
      />

      {loading ? (
        <div className="space-y-5">
          <StatCardSkeleton count={4} />
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
              <SkeletonLine className="h-4 w-36" />
              <SkeletonLine className="h-16 w-full" />
              <SkeletonLine className="h-16 w-full" />
            </div>
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-4">
              <SkeletonLine className="h-4 w-28" />
              <SkeletonLine className="h-12 w-full" />
              <SkeletonLine className="h-12 w-full" />
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* 4 Clickable Executive KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={BookOpen}
              tone="brand"
              title="Enrolled Courses"
              value={enrolledCount.toLocaleString()}
              badge={completedCount > 0 ? <Badge color="green">{completedCount} done</Badge> : null}
              subtitle={`${inProgressCount} active · ${completedCount} completed`}
              to="/student/courses"
            />
            <StatCard
              icon={TrendingUp}
              tone="default"
              title="Average Progress"
              value={`${overallProgress}%`}
              subtitle={
                enrolledCount > 0
                  ? `Across ${enrolledCount} enrolled course${enrolledCount === 1 ? '' : 's'}`
                  : 'Enroll in a course to track progress'
              }
              to="/student/courses"
            />
            <StatCard
              icon={ClipboardCheck}
              tone={quizAttempts > 0 && passRate >= 70 ? 'success' : 'warning'}
              title="Quizzes Passed"
              value={`${quizzesPassed}/${quizAttempts}`}
              badge={quizAttempts > 0 ? <Badge color={passRate >= 70 ? 'green' : 'yellow'}>{passRate}%</Badge> : null}
              subtitle={
                quizAttempts > 0
                  ? `${quizAttempts} total attempt${quizAttempts === 1 ? '' : 's'}`
                  : 'No quiz attempts yet'
              }
              to="/student/quizzes"
            />
            <StatCard
              icon={Award}
              tone={certificates.length > 0 ? 'success' : 'default'}
              title="Certificates"
              value={certificates.length.toLocaleString()}
              subtitle={
                certificates.length > 0
                  ? 'Verified completion credentials'
                  : 'Complete a course to earn one'
              }
              to="/student/certificates"
            />
          </div>

          {/* Main Grid: Active Learning & Certificates */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Continue Learning */}
            <section className="rounded-xl border border-slate-200/80 bg-white lg:col-span-8">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Continue Learning</h2>
                  <p className="text-[11px] text-slate-500">
                    Active courses appear first so you can resume quickly
                  </p>
                </div>
                <Link
                  to="/student/courses"
                  className="text-xs font-medium text-brand-600 transition-colors hover:text-brand-700 hover:underline"
                >
                  All courses →
                </Link>
              </div>

              {continueList.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={BookOpen}
                    title="No enrolled courses yet"
                    description="Explore the public course catalog and enroll to start tracking your lessons and progress."
                    action={
                      <Link to="/courses">
                        <Button size="sm">Browse Catalog</Button>
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {continueList.map((item) => {
                    const stage = getCourseStage(item);
                    const lessonUrl = item.last_lesson_id
                      ? `/learn/${item.course_id}/lesson/${item.last_lesson_id}`
                      : `/courses/${item.course_id}`;

                    return (
                      <Link
                        key={item.enrollment_id}
                        to={lessonUrl}
                        className="group flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900 transition-colors group-hover:text-brand-600">
                              {item.course_title}
                            </p>
                            {stage.key === 'not_started' ? (
                              <Badge color="slate">Not Started</Badge>
                            ) : (
                              <StatusBadge status={stage.key} />
                            )}
                          </div>

                          <p className="truncate text-xs text-slate-500">
                            {item.last_lesson_title
                              ? `Last lesson: ${item.last_lesson_title}`
                              : 'Ready to begin your first lesson'}
                          </p>

                          <div className="flex max-w-md items-center gap-2.5">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  stage.key === 'completed' ? 'bg-emerald-600' : 'bg-brand-600'
                                }`}
                                style={{ width: `${stage.pct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-medium text-slate-600 tabular-nums">
                              {stage.pct}%
                            </span>
                          </div>
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200/80 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors group-hover:border-brand-600/40 group-hover:text-brand-600">
                          {stage.cta}
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Recent Certificates */}
            <section className="flex flex-col rounded-xl border border-slate-200/80 bg-white lg:col-span-4">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Earned Certificates</h2>
                  <p className="text-[11px] text-slate-500">Verified credentials</p>
                </div>
                <Link
                  to="/student/certificates"
                  className="text-xs font-medium text-brand-600 transition-colors hover:text-brand-700 hover:underline"
                >
                  View all →
                </Link>
              </div>

              <div className="flex-1 p-4">
                {certificates.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                      <Award className="h-4 w-4" />
                    </div>
                    <p className="mt-3 text-xs font-semibold text-slate-900">
                      No certificates yet
                    </p>
                    <p className="mt-1 max-w-52 text-[11px] text-slate-500">
                      Complete a course and pass its final assessment to claim one.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {certificates.slice(0, 4).map((cert) => {
                      const certTitle =
                        cert.course_title ||
                        courseTitleById.get(Number(cert.course_id)) ||
                        'Course Certificate';

                      return (
                        <div
                          key={cert.certificate_id}
                          className="flex items-start justify-between gap-2.5 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-900">
                                {certTitle}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                                Issued {formatDate(cert.issued_at)}
                              </p>
                              {cert.verification_code && (
                                <p className="mt-0.5 truncate font-mono text-[10px] text-slate-400">
                                  ID: {cert.verification_code.slice(0, 12)}…
                                </p>
                              )}
                            </div>
                          </div>
                          <Link
                            to={`/verify/${encodeURIComponent(cert.verification_code)}`}
                            title="Verify credential"
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-brand-600"
                          >
                            Verify <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      )}

      <AiTutorDrawer open={aiOpen} onClose={() => setAiOpen(false)} mode="platform" />
    </div>
  );
}