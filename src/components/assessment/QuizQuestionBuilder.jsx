import { useState } from 'react';
import { Plus, Trash2, Check, CheckCircle2, X, Loader2 } from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Badge, Button } from '../common/UI';
import ConfirmDialog from '../common/ConfirmDialog';

const QUESTION_TYPE_LABELS = {
  single_choice: 'Single Choice',
  multiple_choice: 'Multiple Choice',
  true_false: 'True / False',
  short_answer: 'Short Answer',
};

function createInitialForm() {
  return {
    question_text: '',
    question_type: 'single_choice',
    points: '1',
    explanation: '',
    trueFalseCorrect: 'true',
    options: [
      { option_text: '', is_correct: true },
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
      { option_text: '', is_correct: false },
    ],
  };
}

export default function QuizQuestionBuilder({ quiz, onRefresh, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState(createInitialForm);
  const [saving, setSaving] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  if (!quiz) return null;

  const questions = Array.isArray(quiz.questions) ? quiz.questions : [];

  const handleTypeChange = (nextType) => {
    setForm((prev) => {
      if (nextType === 'single_choice') {
        const opts =
          prev.options.length >= 2
            ? prev.options.map((o, idx) => ({ ...o, is_correct: idx === 0 }))
            : [
                { option_text: '', is_correct: true },
                { option_text: '', is_correct: false },
              ];
        return { ...prev, question_type: nextType, options: opts };
      }
      return { ...prev, question_type: nextType };
    });
  };

  const handleOptionText = (index, text) => {
    setForm((prev) => ({
      ...prev,
      options: prev.options.map((opt, idx) =>
        idx === index ? { ...opt, option_text: text } : opt
      ),
    }));
  };

  const handleToggleCorrect = (index) => {
    setForm((prev) => {
      if (prev.question_type === 'single_choice') {
        return {
          ...prev,
          options: prev.options.map((opt, idx) => ({ ...opt, is_correct: idx === index })),
        };
      }
      return {
        ...prev,
        options: prev.options.map((opt, idx) =>
          idx === index ? { ...opt, is_correct: !opt.is_correct } : opt
        ),
      };
    });
  };

  const handleAddOption = () => {
    if (form.options.length >= 20) return;
    setForm((prev) => ({
      ...prev,
      options: [...prev.options, { option_text: '', is_correct: false }],
    }));
  };

  const handleRemoveOption = (index) => {
    if (form.options.length <= 2) return;
    setForm((prev) => {
      const remaining = prev.options.filter((_, idx) => idx !== index);
      if (prev.question_type === 'single_choice' && !remaining.some((o) => o.is_correct)) {
        remaining[0] = { ...remaining[0], is_correct: true };
      }
      return { ...prev, options: remaining };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = form.question_text.trim();
    if (!text) {
      toast.error('Enter question text.');
      return;
    }

    const points = Number(form.points);
    if (!Number.isFinite(points) || points < 0.01) {
      toast.error('Points must be at least 0.01.');
      return;
    }

    const payload = {
      question_text: text,
      question_type: form.question_type,
      points,
    };

    if (form.explanation.trim()) {
      payload.explanation = form.explanation.trim();
    }

    if (form.question_type === 'true_false') {
      payload.options = [
        { option_text: 'True', is_correct: form.trueFalseCorrect === 'true' },
        { option_text: 'False', is_correct: form.trueFalseCorrect === 'false' },
      ];
    } else if (
      form.question_type === 'single_choice' ||
      form.question_type === 'multiple_choice'
    ) {
      const cleaned = form.options
        .map((o) => ({ option_text: o.option_text.trim(), is_correct: Boolean(o.is_correct) }))
        .filter((o) => o.option_text.length > 0);

      if (cleaned.length < 2) {
        toast.error('Provide at least two answer choices.');
        return;
      }

      const correctCount = cleaned.filter((o) => o.is_correct).length;
      if (form.question_type === 'single_choice' && correctCount !== 1) {
        toast.error('Select exactly one correct choice.');
        return;
      }
      if (form.question_type === 'multiple_choice' && correctCount < 1) {
        toast.error('Select at least one correct choice.');
        return;
      }

      payload.options = cleaned;
    }

    setSaving(true);
    try {
      await api.post(`/quizzes/${quiz.quiz_id}/questions`, payload);
      setForm(createInitialForm());
      toast.success('Question added.');
      await onRefresh?.(quiz.quiz_id);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to add question.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    setSaving(true);
    try {
      await api.delete(`/quizzes/questions/${deleteTargetId}`);
      setDeleteTargetId(null);
      toast.success('Question deleted.');
      await onRefresh?.(quiz.quiz_id);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to delete question.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">{quiz.title}</h4>
          <p className="text-xs text-slate-500">{questions.length} question(s)</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close question builder"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5"
      >
        <div className="grid gap-2.5 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600">Type</label>
            <select
              value={form.question_type}
              onChange={(e) => handleTypeChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 outline-none focus:border-brand-600"
            >
              <option value="single_choice">Choose (Single Answer)</option>
              <option value="multiple_choice">Choose (Multiple Answers)</option>
              <option value="true_false">True / False</option>
              <option value="short_answer">Short Answer</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600">Points</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="1000"
              required
              value={form.points}
              onChange={(e) => setForm({ ...form, points: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-brand-600"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600">Question</label>
          <textarea
            rows={2}
            required
            value={form.question_text}
            onChange={(e) => setForm({ ...form, question_text: e.target.value })}
            placeholder="Write the question prompt..."
            className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs outline-none focus:border-brand-600"
          />
        </div>

        {(form.question_type === 'single_choice' || form.question_type === 'multiple_choice') && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-600">
                Choices ({form.question_type === 'single_choice' ? '1 correct' : '1+ correct'})
              </span>
              <button
                type="button"
                onClick={handleAddOption}
                className="text-[11px] font-medium text-brand-600 hover:underline cursor-pointer"
              >
                + Add choice
              </button>
            </div>
            <div className="space-y-1.5">
              {form.options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type={form.question_type === 'single_choice' ? 'radio' : 'checkbox'}
                    name={`correct-opt-${quiz.quiz_id}`}
                    checked={opt.is_correct}
                    onChange={() => handleToggleCorrect(idx)}
                    className="h-3.5 w-3.5 accent-brand-600 cursor-pointer"
                  />
                  <input
                    type="text"
                    value={opt.option_text}
                    onChange={(e) => handleOptionText(idx, e.target.value)}
                    placeholder={`Choice ${idx + 1}`}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                  />
                  {form.options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(idx)}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {form.question_type === 'true_false' && (
          <div className="flex gap-2">
            {['true', 'false'].map((val) => {
              const selected = form.trueFalseCorrect === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => setForm({ ...form, trueFalseCorrect: val })}
                  className={`flex-1 rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition cursor-pointer ${
                    selected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {selected && <Check className="mr-1 inline h-3.5 w-3.5" />}
                  {val}
                </button>
              );
            })}
          </div>
        )}

        {form.question_type === 'short_answer' && (
          <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
            Learners submit a written answer graded manually.
          </p>
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            placeholder="Explanation (optional)"
            className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
          />
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            Add
          </Button>
        </div>
      </form>

      <div className="space-y-2">
        {questions.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-400">
            No questions yet. Add at least one before publishing.
          </p>
        ) : (
          questions.map((q, idx) => (
            <div
              key={q.question_id}
              className="rounded-lg border border-slate-200/80 bg-white p-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-slate-900">
                      {idx + 1}. {q.question_text}
                    </span>
                    <Badge color="slate">
                      {QUESTION_TYPE_LABELS[q.question_type] || q.question_type}
                    </Badge>
                    <Badge color="blue">{Number(q.points)} pt</Badge>
                  </div>
                  {Array.isArray(q.options) && q.options.length > 0 && (
                    <div className="mt-2 grid gap-1 sm:grid-cols-2">
                      {q.options.map((opt) => (
                        <div
                          key={opt.option_id}
                          className={`flex items-center gap-1.5 rounded-md px-2 py-1 ${
                            opt.is_correct
                              ? 'bg-emerald-50 font-medium text-emerald-800'
                              : 'bg-slate-50 text-slate-600'
                          }`}
                        >
                          {opt.is_correct && (
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                          )}
                          <span className="truncate">{opt.option_text}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDeleteTargetId(q.question_id)}
                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  aria-label="Delete question"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
        title="Delete question?"
        message="This removes the question and its options from the quiz."
        confirmLabel="Delete"
        loading={saving}
      />
    </div>
  );
}