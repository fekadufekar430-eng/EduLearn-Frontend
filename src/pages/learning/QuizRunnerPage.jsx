import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowLeft,
  Award,
  Loader2,
  Play,
  ShieldCheck,
  Eye,
  EyeOff,
  Send,
  ClipboardList,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';
import { formatDateTime } from '../../utils/formatters';
import { Badge, Button, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';

const QUESTION_TYPE_LABELS = {
  single_choice: 'Single Choice',
  multiple_choice: 'Multiple Choice',
  true_false: 'True / False',
  short_answer: 'Short Answer',
};

function formatTime(secs) {
  const safe = Math.max(0, Math.floor(secs));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function computeRemainingSeconds(startedAt, timeLimitMinutes) {
  if (!timeLimitMinutes) return null;
  const startMs = new Date(startedAt).getTime();
  if (Number.isNaN(startMs)) return Number(timeLimitMinutes) * 60;
  const deadlineMs = startMs + Number(timeLimitMinutes) * 60000;
  return Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
}

export default function QuizRunnerPage() {
  const { quizId } = useParams();
  const { user } = useAuth();
  const toast = useToast();

  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';
  const isInstructor = user?.role === 'instructor' || user?.role_key === 'instructor';
  const isStaff = isAdmin || isInstructor;

  const [quiz, setQuiz] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Active Student Attempt State
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [startingAttempt, setStartingAttempt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [submissionResult, setSubmissionResult] = useState(null);

  // Staff Inspection State
  const [showAnswerKey, setShowAnswerKey] = useState(true);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const autoSubmitTriggered = useRef(false);

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    setLoadError('');

    try {
      if (isStaff) {
        const res = await api.get(`/quizzes/${quizId}/manage`);
        setQuiz(res.data?.data || null);
        setAttempts([]);
        setActiveAttempt(null);
      } else {
        const [quizRes, attRes] = await Promise.all([
          api.get(`/quizzes/${quizId}`),
          api.get(`/quizzes/${quizId}/attempts/me`).catch(() => ({ data: { data: [] } })),
        ]);

        const loadedQuiz = quizRes.data?.data || null;
        const attemptList = Array.isArray(attRes.data?.data) ? attRes.data.data : [];

        setQuiz(loadedQuiz);
        setAttempts(attemptList);

        const openAttempt = attemptList.find((a) => a.status === 'in_progress') || null;
        if (openAttempt && loadedQuiz) {
          setActiveAttempt(openAttempt);
          setSecondsLeft(
            computeRemainingSeconds(openAttempt.started_at, loadedQuiz.time_limit_minutes)
          );
          autoSubmitTriggered.current = false;
        }
      }
    } catch (err) {
      setLoadError(extractApiError(err, 'Unable to load this quiz.'));
      setQuiz(null);
    } finally {
      setLoading(false);
    }
  }, [quizId, isStaff]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const buildSubmissionPayload = useCallback(() => {
    if (!quiz || !Array.isArray(quiz.questions)) return [];

    const payload = [];
    for (const q of quiz.questions) {
      const val = answers[q.question_id];

      if (q.question_type === 'short_answer') {
        payload.push({
          question_id: Number(q.question_id),
          answer_text: typeof val === 'string' ? val : '',
        });
      } else if (q.question_type === 'multiple_choice') {
        const selectedIds = Array.isArray(val) ? val.map(Number).filter(Boolean) : [];
        if (selectedIds.length > 0) {
          payload.push({
            question_id: Number(q.question_id),
            selected_option_ids: selectedIds,
          });
        }
      } else if (val !== undefined && val !== null && val !== '') {
        payload.push({
          question_id: Number(q.question_id),
          selected_option_ids: [Number(val)],
        });
      }
    }
    return payload;
  }, [quiz, answers]);

  const handleSubmitAttempt = useCallback(async () => {
    if (!activeAttempt || submitting) return;

    setSubmitting(true);
    try {
      const answerPayload = buildSubmissionPayload();
      const res = await api.post(`/quizzes/attempts/${activeAttempt.attempt_id}/submit`, {
        answers: answerPayload,
      });

      const result = res.data?.data || null;
      setSubmissionResult(result);
      setActiveAttempt(null);
      setSecondsLeft(null);
      toast.success(
        result?.manual_review_required
          ? 'Submitted for manual grading.'
          : result?.passed
            ? 'Quiz passed!'
            : 'Quiz submitted.'
      );

      const attRes = await api
        .get(`/quizzes/${quizId}/attempts/me`)
        .catch(() => ({ data: { data: [] } }));
      setAttempts(Array.isArray(attRes.data?.data) ? attRes.data.data : []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to submit quiz answers.'));
      if (err?.response?.status === 409) {
        setActiveAttempt(null);
        setSecondsLeft(null);
        const attRes = await api
          .get(`/quizzes/${quizId}/attempts/me`)
          .catch(() => ({ data: { data: [] } }));
        setAttempts(Array.isArray(attRes.data?.data) ? attRes.data.data : []);
      }
    } finally {
      setSubmitting(false);
    }
  }, [activeAttempt, submitting, buildSubmissionPayload, quizId, toast]);

  // Countdown timer for timed attempts
  useEffect(() => {
    if (!activeAttempt || secondsLeft === null || submitting) return undefined;

    if (secondsLeft <= 0) {
      if (!autoSubmitTriggered.current) {
        autoSubmitTriggered.current = true;
        handleSubmitAttempt();
      }
      return undefined;
    }

    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);

    return () => clearInterval(timer);
  }, [activeAttempt, secondsLeft, submitting, handleSubmitAttempt]);

  const handleStartAttempt = async () => {
    if (!quiz) return;
    setStartingAttempt(true);
    setSubmissionResult(null);
    setAnswers({});
    autoSubmitTriggered.current = false;

    try {
      const res = await api.post(`/quizzes/${quiz.quiz_id}/attempts`);
      const started = res.data?.data;
      setActiveAttempt(started);
      setSecondsLeft(
        started?.time_limit_minutes
          ? computeRemainingSeconds(started.started_at, started.time_limit_minutes)
          : null
      );
    } catch (err) {
      const existingId = err?.response?.data?.errors?.[0]?.attempt_id;
      if (err?.response?.status === 409 && existingId) {
        await loadQuiz();
      } else {
        toast.error(extractApiError(err, 'Could not start a new quiz attempt.'));
      }
    } finally {
      setStartingAttempt(false);
    }
  };

  const handleToggleQuizStatus = async () => {
    if (!quiz || !isStaff) return;
    const nextStatus = quiz.status === 'published' ? 'draft' : 'published';
    setTogglingStatus(true);
    try {
      await api.patch(`/quizzes/${quiz.quiz_id}`, { status: nextStatus });
      setQuiz((prev) => ({ ...prev, status: nextStatus }));
      toast.success(`Quiz set to ${nextStatus}.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to change quiz status.'));
    } finally {
      setTogglingStatus(false);
    }
  };

  const handleSingleSelect = (questionId, optionId) => {
    if (isStaff || !activeAttempt) return;
    setAnswers((prev) => ({ ...prev, [questionId]: Number(optionId) }));
  };

  const handleMultiToggle = (questionId, optionId) => {
    if (isStaff || !activeAttempt) return;
    const numericId = Number(optionId);
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId]) ? prev[questionId] : [];
      const next = current.includes(numericId)
        ? current.filter((item) => item !== numericId)
        : [...current, numericId];
      return { ...prev, [questionId]: next };
    });
  };

  const handleTextChange = (questionId, value) => {
    if (isStaff || !activeAttempt) return;
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const questions = useMemo(
    () => (Array.isArray(quiz?.questions) ? quiz.questions : []),
    [quiz]
  );

  const answeredCount = useMemo(() => {
    return questions.filter((q) => {
      const val = answers[q.question_id];
      if (q.question_type === 'short_answer') return typeof val === 'string' && val.trim().length > 0;
      if (q.question_type === 'multiple_choice') return Array.isArray(val) && val.length > 0;
      return val !== undefined && val !== null && val !== '';
    }).length;
  }, [questions, answers]);

  const backLink = isAdmin
    ? '/admin/courses'
    : isInstructor
      ? '/instructor/courses'
      : '/student/quizzes';

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-surface text-xs text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
        Loading quiz...
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-surface px-4 py-14">
        <div className="mx-auto max-w-lg">
          <EmptyState
            icon={ClipboardList}
            title="Quiz unavailable"
            description={loadError || 'This quiz could not be found or requires enrollment.'}
            action={
              <Link to={backLink}>
                <Button size="sm">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </Button>
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const maxAttemptsReached =
    !isStaff &&
    quiz.max_attempts !== null &&
    quiz.max_attempts !== undefined &&
    attempts.length >= Number(quiz.max_attempts);

  return (
    <div className="min-h-screen bg-surface py-6 px-4 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-5">
        {/* Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-navy-900 p-5 text-white">
          <div className="min-w-0">
            <Link
              to={backLink}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-300 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{quiz.title}</h1>
              {Boolean(quiz.is_final_assessment) && <Badge color="blue">Final</Badge>}
              {isStaff && <StatusBadge status={quiz.status} />}
            </div>
            <p className="mt-1 text-xs text-slate-300 tabular-nums">
              {questions.length} questions · Pass {Number(quiz.passing_percentage || 60)}%
              {quiz.time_limit_minutes ? ` · ${quiz.time_limit_minutes} min` : ' · Untimed'}
              {quiz.max_attempts ? ` · Max ${quiz.max_attempts} attempts` : ''}
            </p>
          </div>

          {!isStaff && activeAttempt && (
            <div className="flex items-center gap-2.5">
              <span className="rounded-lg border border-white/10 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 tabular-nums">
                {answeredCount}/{questions.length} answered
              </span>
              {secondsLeft !== null && (
                <div
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold tabular-nums ${
                    secondsLeft < 60
                      ? 'border border-red-400/40 bg-red-500/20 text-red-200'
                      : 'border border-white/10 bg-slate-800 text-blue-200'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>{formatTime(secondsLeft)}</span>
                </div>
              )}
            </div>
          )}

          {isStaff && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAnswerKey((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 cursor-pointer"
              >
                {showAnswerKey ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                {showAnswerKey ? 'Hide Key' : 'Show Key'}
              </button>
              <Button size="sm" disabled={togglingStatus} onClick={handleToggleQuizStatus}>
                {togglingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {quiz.status === 'published' ? 'Move to Draft' : 'Publish'}
              </Button>
            </div>
          )}
        </header>

        {/* Staff Mode Strip */}
        {isStaff && (
          <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-4 py-2.5 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" />
            <span>
              <strong className="text-slate-900">
                {isAdmin ? 'Admin Oversight' : 'Instructor Inspection'}
              </strong>{' '}
              — Viewing live questions and answer keys.
            </span>
          </div>
        )}

        {/* Result Banner */}
        {submissionResult && (
          <section
            className={`rounded-xl border p-5 ${
              submissionResult.manual_review_required
                ? 'border-amber-200 bg-amber-50/70'
                : submissionResult.passed
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-red-200 bg-red-50/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {submissionResult.manual_review_required ? (
                  <Clock className="h-7 w-7 text-amber-600" />
                ) : submissionResult.passed ? (
                  <Award className="h-7 w-7 text-emerald-600" />
                ) : (
                  <XCircle className="h-7 w-7 text-red-600" />
                )}
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    {submissionResult.manual_review_required
                      ? 'Submitted — Awaiting Manual Grading'
                      : submissionResult.passed
                        ? 'Quiz Passed'
                        : 'Not Passed Yet'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-700 tabular-nums">
                    Score:{' '}
                    <strong>
                      {submissionResult.score} / {submissionResult.max_score} pts
                    </strong>
                    {submissionResult.percentage !== null &&
                      submissionResult.percentage !== undefined &&
                      ` (${submissionResult.percentage}%)`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {!maxAttemptsReached && (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={startingAttempt}
                    onClick={handleStartAttempt}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Retake
                  </Button>
                )}
                <Link to="/student/certificates">
                  <Button size="sm">Certificates</Button>
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Student Start Screen */}
        {!isStaff && !activeAttempt && (
          <section className="space-y-5 rounded-xl border border-slate-200/80 bg-white p-5">
            {quiz.description && (
              <p className="text-xs leading-relaxed text-slate-600">{quiz.description}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200/80 bg-slate-50/70 p-4">
              <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs tabular-nums">
                <div>
                  <dt className="text-slate-500">Questions</dt>
                  <dd className="font-semibold text-slate-900">{questions.length}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Pass Grade</dt>
                  <dd className="font-semibold text-slate-900">
                    {Number(quiz.passing_percentage || 60)}%
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Attempts</dt>
                  <dd className="font-semibold text-slate-900">
                    {attempts.length}
                    {quiz.max_attempts ? ` / ${quiz.max_attempts}` : ' (Unlimited)'}
                  </dd>
                </div>
              </dl>

              <Button
                size="sm"
                disabled={startingAttempt || maxAttemptsReached || questions.length === 0}
                onClick={handleStartAttempt}
              >
                {startingAttempt ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                {maxAttemptsReached
                  ? 'Max Attempts Reached'
                  : attempts.length > 0
                    ? 'Start New Attempt'
                    : 'Start Quiz'}
              </Button>
            </div>

            {attempts.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Previous Attempts
                </h3>
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200/80">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-medium uppercase text-slate-500">
                      <tr>
                        <th className="py-2.5 px-3">Attempt</th>
                        <th className="py-2.5 px-3">Score</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {attempts.map((att) => {
                        const isPassed = att.passed === 1 || att.passed === true;
                        const statusKey =
                          att.status === 'submitted'
                            ? 'submitted'
                            : isPassed
                              ? 'passed'
                              : att.status === 'expired'
                                ? 'expired'
                                : 'failed';
                        const statusLabel =
                          att.status === 'submitted'
                            ? 'Pending Grading'
                            : isPassed
                              ? 'Passed'
                              : att.status === 'expired'
                                ? 'Expired'
                                : 'Not Passed';

                        return (
                          <tr key={att.attempt_id}>
                            <td className="py-2.5 px-3 font-medium text-slate-800 tabular-nums">
                              #{att.attempt_number}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-slate-900 tabular-nums">
                              {att.percentage !== null && att.percentage !== undefined
                                ? `${Number(att.percentage)}%`
                                : `${Number(att.score || 0)}/${Number(att.max_score || 0)} pts`}
                            </td>
                            <td className="py-2.5 px-3">
                              <StatusBadge status={statusKey} label={statusLabel} />
                            </td>
                            <td className="py-2.5 px-3 text-right text-slate-500 tabular-nums">
                              {formatDateTime(att.submitted_at || att.started_at)}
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

        {/* Questions List */}
        {(isStaff || activeAttempt) && (
          <>
            {questions.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No questions yet"
                description="Add questions in Content Manager before publishing this quiz."
              />
            ) : (
              <div className="space-y-3">
                {questions.map((q, index) => {
                  const qOptions = Array.isArray(q.options) ? q.options : [];
                  return (
                    <article
                      key={q.question_id}
                      className="rounded-xl border border-slate-200/80 bg-white p-5"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-100 text-[11px] font-semibold text-slate-700 tabular-nums">
                          {index + 1}
                        </span>
                        <Badge color="slate">
                          {QUESTION_TYPE_LABELS[q.question_type] || q.question_type}
                        </Badge>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {Number(q.points)} pt
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-sm font-semibold text-slate-900">
                        {q.question_text}
                      </h3>

                      {(q.question_type === 'single_choice' ||
                        q.question_type === 'true_false') && (
                        <div className="mt-3 space-y-1.5">
                          {qOptions.map((opt) => {
                            const selected =
                              Number(answers[q.question_id]) === Number(opt.option_id);
                            const highlightCorrect =
                              isStaff && showAnswerKey && Boolean(opt.is_correct);

                            return (
                              <label
                                key={opt.option_id}
                                className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs transition-colors ${
                                  isStaff ? 'cursor-default' : 'cursor-pointer'
                                } ${
                                  highlightCorrect
                                    ? 'border-emerald-500 bg-emerald-50 font-medium text-emerald-900'
                                    : selected
                                      ? 'border-brand-600 bg-blue-50/60 font-medium text-slate-900'
                                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`question-${q.question_id}`}
                                  checked={highlightCorrect || selected}
                                  disabled={isStaff || submitting}
                                  onChange={() => handleSingleSelect(q.question_id, opt.option_id)}
                                  className="accent-brand-600"
                                />
                                <span>{opt.option_text}</span>
                                {highlightCorrect && (
                                  <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-emerald-600" />
                                )}
                              </label>
                            );
                          })}
                        </div>
                      )}

                      {q.question_type === 'multiple_choice' && (
                        <div className="mt-3 space-y-1.5">
                          {qOptions.map((opt) => {
                            const selected =
                              Array.isArray(answers[q.question_id]) &&
                              answers[q.question_id].includes(Number(opt.option_id));
                            const highlightCorrect =
                              isStaff && showAnswerKey && Boolean(opt.is_correct);

                            return (
                              <label
                                key={opt.option_id}
                                className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs transition-colors ${
                                  isStaff ? 'cursor-default' : 'cursor-pointer'
                                } ${
                                  highlightCorrect
                                    ? 'border-emerald-500 bg-emerald-50 font-medium text-emerald-900'
                                    : selected
                                      ? 'border-brand-600 bg-blue-50/60 font-medium text-slate-900'
                                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={highlightCorrect || selected}
                                  disabled={isStaff || submitting}
                                  onChange={() => handleMultiToggle(q.question_id, opt.option_id)}
                                  className="accent-brand-600"
                                />
                                <span>{opt.option_text}</span>
                                {highlightCorrect && (
                                  <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-emerald-600" />
                                )}
                              </label>
                            );
                          })}
                        </div>
                      )}

                      {q.question_type === 'short_answer' && (
                        <textarea
                          rows={3}
                          disabled={isStaff || submitting}
                          value={answers[q.question_id] || ''}
                          onChange={(e) => handleTextChange(q.question_id, e.target.value)}
                          placeholder={
                            isStaff
                              ? 'Written response (graded manually)'
                              : 'Write your answer here...'
                          }
                          className="mt-3 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs outline-none transition focus:border-brand-600 disabled:bg-slate-50 disabled:opacity-70"
                        />
                      )}

                      {isStaff && showAnswerKey && q.explanation && (
                        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                          <strong className="text-slate-800">Explanation:</strong> {q.explanation}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {!isStaff && activeAttempt && questions.length > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-5 py-3.5">
                <span className="text-xs text-slate-500 tabular-nums">
                  {answeredCount} of {questions.length} answered
                </span>
                <Button disabled={submitting} onClick={handleSubmitAttempt}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {submitting ? 'Submitting...' : 'Submit Answers'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}