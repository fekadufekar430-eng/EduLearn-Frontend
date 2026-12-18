import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Send,
  Clock,
  ArrowLeft,
  Loader2,
  ShieldCheck,
  Plus,
  Trash2,
  Save,
  RefreshCw,
  Code2,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';
import { formatDateTime } from '../../utils/formatters';
import CodeSandbox from '../../components/editor/CodeSandbox';
import AiTutorDrawer from '../../components/ai/AiTutorDrawer';
import { Badge, Button, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const SUBMISSION_STATUS_LABELS = {
  submitted: 'Submitted',
  evaluating: 'Evaluating',
  passed: 'Passed',
  failed: 'Needs Fix',
  error: 'Error',
};

export default function ExerciseRunner({ exerciseId: propExerciseId, embedded = false, onPassed }) {
  const params = useParams();
  const resolvedId = propExerciseId || params.exerciseId;
  const { user } = useAuth();
  const toast = useToast();

  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';
  const isInstructor = user?.role === 'instructor' || user?.role_key === 'instructor';
  const isStaff = isAdmin || isInstructor;

  const [exercise, setExercise] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [code, setCode] = useState({ html: '', css: '', js: '' });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [savingStaffAction, setSavingStaffAction] = useState(false);
  const [deleteTargetTc, setDeleteTargetTc] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);

  const [newTestCase, setNewTestCase] = useState({
    name: '',
    test_type: 'dom',
    selector: 'h1',
    expected_result: '',
    points: '10',
    is_hidden: false,
  });

  const loadExercise = useCallback(async () => {
    if (!resolvedId) {
      setLoading(false);
      setLoadError('No exercise ID was specified.');
      return;
    }

    setLoading(true);
    setLoadError('');

    try {
      const exRes = await api.get(`/exercises/${resolvedId}`);
      const loaded = exRes.data?.data || null;
      setExercise(loaded);
      setCode({
        html: loaded?.starter_html || '',
        css: loaded?.starter_css || '',
        js: loaded?.starter_js || '',
      });

      if (!isStaff) {
        const subRes = await api
          .get(`/exercises/${resolvedId}/submissions/me`)
          .catch(() => ({ data: { data: [] } }));
        const history = Array.isArray(subRes.data?.data) ? subRes.data.data : [];
        setSubmissions(history);

        if (history.some((s) => s.status === 'passed') && onPassed && loaded) {
          onPassed(loaded.exercise_id);
        }
      } else {
        setSubmissions([]);
      }
    } catch (err) {
      setLoadError(extractApiError(err, 'Failed to load this coding exercise.'));
      setExercise(null);
    } finally {
      setLoading(false);
    }
  }, [resolvedId, isStaff, onPassed]);

  useEffect(() => {
    loadExercise();
  }, [loadExercise]);

  const refreshSubmissions = async () => {
    if (!exercise || isStaff) return;
    try {
      const subRes = await api.get(`/exercises/${exercise.exercise_id}/submissions/me`);
      const history = Array.isArray(subRes.data?.data) ? subRes.data.data : [];
      setSubmissions(history);
      if (history.some((s) => s.status === 'passed') && onPassed) {
        onPassed(exercise.exercise_id);
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Could not refresh submission history.'));
    }
  };

  // Student real DB submission
  const handleStudentSubmit = async () => {
    if (!exercise || isStaff) return;

    setSubmitting(true);
    try {
      const res = await api.post(`/exercises/${exercise.exercise_id}/submissions`, {
        html_code: code.html || '',
        css_code: code.css || '',
        js_code: code.js || '',
      });
      const result = res.data?.data;
      toast.success(
        `Attempt #${result?.attempt_number || ''} submitted (${result?.status || 'queued'}).`
      );
      await refreshSubmissions();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to submit your code.'));
    } finally {
      setSubmitting(false);
    }
  };

  // Staff: Save current editor code as starter code
  const handleSaveStarterCode = async () => {
    if (!exercise || !isStaff) return;
    setSavingStaffAction(true);
    try {
      const res = await api.patch(`/exercises/${exercise.exercise_id}`, {
        starter_html: code.html || '',
        starter_css: code.css || '',
        starter_js: code.js || '',
      });
      setExercise(res.data?.data || exercise);
      toast.success('Starter code saved.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save starter code.'));
    } finally {
      setSavingStaffAction(false);
    }
  };

  // Staff: Toggle Draft / Published
  const handleToggleExerciseStatus = async () => {
    if (!exercise || !isStaff) return;
    const nextStatus = exercise.status === 'published' ? 'draft' : 'published';
    setSavingStaffAction(true);
    try {
      const res = await api.patch(`/exercises/${exercise.exercise_id}`, {
        status: nextStatus,
      });
      setExercise(res.data?.data || { ...exercise, status: nextStatus });
      toast.success(`Exercise set to ${nextStatus}.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update exercise status.'));
    } finally {
      setSavingStaffAction(false);
    }
  };

  // Staff: Add Test Case (draft only)
  const handleAddTestCase = async (e) => {
    e.preventDefault();
    if (!exercise || !isStaff || !newTestCase.name.trim()) return;

    setSavingStaffAction(true);
    try {
      const definition =
        newTestCase.test_type === 'dom'
          ? { selector: newTestCase.selector.trim() || 'body', exists: true }
          : newTestCase.test_type === 'css'
            ? { selector: newTestCase.selector.trim() || 'body', property: 'color' }
            : { expression: newTestCase.selector.trim() || 'true' };

      const payload = {
        name: newTestCase.name.trim(),
        test_type: newTestCase.test_type,
        test_definition: definition,
        points: Number(newTestCase.points) || 10,
        is_hidden: Boolean(newTestCase.is_hidden),
      };

      if (newTestCase.expected_result.trim()) {
        payload.expected_result = newTestCase.expected_result.trim();
      }

      await api.post(`/exercises/${exercise.exercise_id}/test-cases`, payload);
      setNewTestCase({
        name: '',
        test_type: 'dom',
        selector: 'h1',
        expected_result: '',
        points: '10',
        is_hidden: false,
      });
      toast.success('Test case added.');
      await loadExercise();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to add test case.'));
    } finally {
      setSavingStaffAction(false);
    }
  };

  // Staff: Confirm Delete Test Case
  const handleConfirmDeleteTestCase = async () => {
    if (!exercise || !isStaff || !deleteTargetTc) return;
    setSavingStaffAction(true);
    try {
      await api.delete(
        `/exercises/${exercise.exercise_id}/test-cases/${deleteTargetTc.test_case_id}`
      );
      setDeleteTargetTc(null);
      toast.success('Test case deleted.');
      await loadExercise();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete test case.'));
    } finally {
      setSavingStaffAction(false);
    }
  };

  const backLink = isAdmin
    ? '/admin/courses'
    : isInstructor
      ? '/instructor/courses'
      : '/student/courses';

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center bg-surface text-xs text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
        Loading exercise...
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className={embedded ? 'p-4' : 'mx-auto max-w-xl px-4 py-14'}>
        <EmptyState
          icon={Code2}
          title="Exercise unavailable"
          description={loadError || 'Exercise not found or requires course enrollment.'}
          action={
            !embedded && (
              <Link to={backLink}>
                <Button size="sm">
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </Button>
              </Link>
            )
          }
        />
      </div>
    );
  }

  const testCases = Array.isArray(exercise.test_cases) ? exercise.test_cases : [];
  const instructionLines = String(exercise.instructions || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className={embedded ? 'space-y-4' : 'min-h-screen bg-surface py-6 px-4 sm:px-6'}>
      <div className={embedded ? 'space-y-4' : 'mx-auto max-w-6xl space-y-4'}>
        {!embedded && (
          <Link
            to={backLink}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Courses
          </Link>
        )}

        {/* Staff Control Strip */}
        {isStaff && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" />
              <span className="font-medium">
                {isAdmin ? 'Admin Oversight' : 'Instructor Mode'}
              </span>
              <StatusBadge status={exercise.status} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={savingStaffAction}
                onClick={handleSaveStarterCode}
              >
                <Save className="h-3.5 w-3.5" /> Save Starter Code
              </Button>
              <Button
                size="sm"
                disabled={savingStaffAction}
                onClick={handleToggleExerciseStatus}
              >
                {savingStaffAction && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {exercise.status === 'published' ? 'Move to Draft' : 'Publish'}
              </Button>
            </div>
          </div>
        )}

        {/* Instructions Card */}
        <section className="rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                <Code2 className="h-4 w-4" />
              </div>
              <h1 className="text-base font-semibold text-slate-900">{exercise.title}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge color="blue">
                Pass {Number(exercise.passing_score)}/{Number(exercise.max_score)} pts
              </Badge>
              {exercise.max_attempts && (
                <Badge color="slate">Max {exercise.max_attempts} attempts</Badge>
              )}
              <Button variant="secondary" size="sm" onClick={() => setAiOpen(true)}>
                <Sparkles className="h-3.5 w-3.5 text-brand-600" /> AI Hint
              </Button>
            </div>
          </div>

          {instructionLines.length > 1 ? (
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-slate-600">
              {instructionLines.map((line, idx) => (
                <li key={idx}>{line}</li>
              ))}
            </ol>
          ) : (
            <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-slate-600">
              {exercise.instructions}
            </p>
          )}
        </section>

        {/* Sandboxed Live Code Editor */}
        <CodeSandbox
          key={exercise.exercise_id}
          initialHtml={exercise.starter_html || ''}
          initialCss={exercise.starter_css || ''}
          initialJs={exercise.starter_js || ''}
          height="380px"
          onCodeChange={setCode}
          extraActions={
            !isStaff ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handleStudentSubmit}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Send className="h-3 w-3" />
                )}
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            ) : null
          }
        />

        {/* Test Cases */}
        <section className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Test Cases ({testCases.length})
            </h2>
            {isStaff && exercise.status !== 'draft' && (
              <span className="text-xs text-amber-700">
                Switch to Draft above to add or remove test cases.
              </span>
            )}
          </div>

          {testCases.length === 0 ? (
            <p className="text-xs text-slate-500">
              {isStaff
                ? 'Add at least one test case before publishing this exercise.'
                : 'Your submission will be evaluated automatically against the test suite.'}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200/80">
              {testCases.map((tc) => (
                <li
                  key={tc.test_case_id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-slate-900">{tc.name}</span>
                    <Badge color="slate">{tc.test_type}</Badge>
                    <Badge color="blue">{Number(tc.points)} pts</Badge>
                    {Boolean(tc.is_hidden) && <Badge color="yellow">Hidden</Badge>}
                  </div>
                  {isStaff && exercise.status === 'draft' && (
                    <button
                      type="button"
                      disabled={savingStaffAction}
                      onClick={() => setDeleteTargetTc(tc)}
                      className="rounded p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      aria-label="Delete test case"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Add Test Case Form (Staff + Draft only) */}
          {isStaff && exercise.status === 'draft' && (
            <form
              onSubmit={handleAddTestCase}
              className="space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-4"
            >
              <p className="text-xs font-semibold text-slate-800">Add Test Case</p>
              <div className="grid gap-2.5 sm:grid-cols-4">
                <input
                  type="text"
                  required
                  value={newTestCase.name}
                  onChange={(e) => setNewTestCase({ ...newTestCase, name: e.target.value })}
                  placeholder="Test case name..."
                  className="sm:col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                />
                <select
                  value={newTestCase.test_type}
                  onChange={(e) => setNewTestCase({ ...newTestCase, test_type: e.target.value })}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                >
                  <option value="dom">DOM Check</option>
                  <option value="css">CSS Check</option>
                  <option value="js_output">JS Output</option>
                  <option value="custom">Custom</option>
                </select>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={newTestCase.points}
                  onChange={(e) => setNewTestCase({ ...newTestCase, points: e.target.value })}
                  placeholder="Points"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                />
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={newTestCase.selector}
                  onChange={(e) => setNewTestCase({ ...newTestCase, selector: e.target.value })}
                  placeholder="CSS selector or JS expression (e.g. h1, .card)"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                />
                <input
                  type="text"
                  value={newTestCase.expected_result}
                  onChange={(e) =>
                    setNewTestCase({ ...newTestCase, expected_result: e.target.value })
                  }
                  placeholder="Expected output (optional)"
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newTestCase.is_hidden}
                    onChange={(e) =>
                      setNewTestCase({ ...newTestCase, is_hidden: e.target.checked })
                    }
                    className="h-3.5 w-3.5 accent-brand-600"
                  />
                  Hidden from students
                </label>
                <Button type="submit" size="sm" disabled={savingStaffAction}>
                  <Plus className="h-3.5 w-3.5" /> Add Test Case
                </Button>
              </div>
            </form>
          )}
        </section>

        {/* Student Submission History */}
        {!isStaff && (
          <section className="rounded-xl border border-slate-200/80 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Clock className="h-3.5 w-3.5" /> Submissions ({submissions.length})
              </h2>
              <Button variant="ghost" size="sm" onClick={refreshSubmissions}>
                <RefreshCw className="h-3.5 w-3.5" /> Refresh
              </Button>
            </div>

            {submissions.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No submissions yet. Write your solution above and click Submit.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                {submissions.map((sub) => (
                  <div
                    key={sub.submission_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                  >
                    <div>
                      <p className="font-medium text-slate-900">Attempt #{sub.attempt_number}</p>
                      <p className="text-[11px] text-slate-400 tabular-nums">
                        {formatDateTime(sub.submitted_at)}
                      </p>
                      {sub.feedback && (
                        <p className="mt-1 text-xs text-slate-600">{sub.feedback}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                        {sub.score !== null && sub.score !== undefined
                          ? `${Number(sub.score)}/${Number(sub.max_score)} pts`
                          : 'Pending'}
                      </span>
                      <StatusBadge
                        status={sub.status}
                        label={SUBMISSION_STATUS_LABELS[sub.status]}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Hint-Only Socratic AI Coach */}
      <AiTutorDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        mode="exercise"
        subtitle={exercise.title}
        context={{
          exerciseId: Number(exercise.exercise_id),
          code,
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTargetTc)}
        onClose={() => !savingStaffAction && setDeleteTargetTc(null)}
        onConfirm={handleConfirmDeleteTestCase}
        title="Delete test case?"
        message={
          deleteTargetTc ? `Remove "${deleteTargetTc.name}" from this exercise?` : ''
        }
        confirmLabel="Delete"
        loading={savingStaffAction}
      />
    </div>
  );
}