import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Clock,
  Loader2,
  X,
  BookOpen,
  Layers,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { fetchCategories } from '../../services/catalogApi';
import { formatLevel, formatUserName } from '../../utils/formatters';
import { Button, Badge, PageHeader } from '../../components/common/UI';
import CourseThumbnailPicker from '../../components/course/CourseThumbnailPicker';

const STEPS = [
  { id: 1, label: 'Course Details' },
  { id: 2, label: 'Curriculum Outline' },
  { id: 3, label: 'Review & Save' },
];

function createEmptyForm(defaultInstructorId = '') {
  return {
    title: '',
    instructor_id: defaultInstructorId,
    category_id: '',
    level: 'beginner',
    estimated_duration_minutes: '',
    short_description: '',
    description: '',
    thumbnailFile: null,
    thumbnailName: '',
    thumbnailPreview: '',
    objectives: [],
  };
}

export default function InstructorAddCoursePage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';

  const [step, setStep] = useState(1);
  const [categories, setCategories] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  const [form, setForm] = useState(() => createEmptyForm());
  const [newObjective, setNewObjective] = useState('');

  // Start clean without pre-filled placeholder modules or lessons
  const [modules, setModules] = useState([]);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newLessonTitles, setNewLessonTitles] = useState({});

  useEffect(() => {
    let active = true;

    fetchCategories()
      .then((list) => {
        if (active) setCategories(list);
      })
      .catch(() => {});

    if (isAdmin) {
      api
        .get('/admin/users', { params: { role: 'instructor', status: 'active', limit: 100 } })
        .then((res) => {
          if (!active) return;
          const raw = res.data?.data;
          const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
          setInstructors(list);
          if (list.length > 0) {
            setForm((prev) => ({
              ...prev,
              instructor_id: prev.instructor_id || String(list[0].user_id),
            }));
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const validateStep1 = () => {
    if (form.title.trim().length < 3) {
      toast.error('Course title must be at least 3 characters.');
      return false;
    }
    if (isAdmin && !form.instructor_id) {
      toast.error('Assign an active instructor before continuing.');
      return false;
    }
    return true;
  };

  const handleStepClick = (targetStep) => {
    if (targetStep > 1 && !validateStep1()) return;
    setStep(targetStep);
  };

  const addObjective = () => {
    const text = newObjective.trim();
    if (!text) return;
    setForm((prev) => ({ ...prev, objectives: [...prev.objectives, text] }));
    setNewObjective('');
  };

  const removeObjective = (index) => {
    setForm((prev) => ({
      ...prev,
      objectives: prev.objectives.filter((_, i) => i !== index),
    }));
  };

  const addModule = () => {
    const title = newModuleTitle.trim();
    if (!title) return;
    setModules((prev) => [...prev, { id: Date.now(), title, lessons: [] }]);
    setNewModuleTitle('');
  };

  const removeModule = (moduleId) => {
    setModules((prev) => prev.filter((m) => m.id !== moduleId));
  };

  const addLessonToModule = (moduleId) => {
    const lessonTitle = (newLessonTitles[moduleId] || '').trim();
    if (!lessonTitle) return;
    setModules((prev) =>
      prev.map((m) => (m.id === moduleId ? { ...m, lessons: [...m.lessons, lessonTitle] } : m))
    );
    setNewLessonTitles((prev) => ({ ...prev, [moduleId]: '' }));
  };

  const removeLessonFromModule = (moduleId, lessonIndex) => {
    setModules((prev) =>
      prev.map((m) =>
        m.id === moduleId
          ? { ...m, lessons: m.lessons.filter((_, idx) => idx !== lessonIndex) }
          : m
      )
    );
  };

  const handleCreateCourse = async (publishAfterCreate) => {
    if (!validateStep1()) {
      setStep(1);
      return;
    }

    const trimmedTitle = form.title.trim();
    setSubmitting(true);
    try {
      const durationMinutes = Number(form.estimated_duration_minutes);
      const payload = {
        title: trimmedTitle,
        level: form.level,
        short_description:
          form.short_description.trim() || form.description.trim().slice(0, 200) || null,
        description: form.description.trim() || null,
        objectives: form.objectives.map((o) => o.trim()).filter(Boolean),
      };

      if (isAdmin && form.instructor_id) {
        payload.instructor_id = Number(form.instructor_id);
      }
      if (form.category_id) {
        payload.category_id = Number(form.category_id);
      }
      if (Number.isFinite(durationMinutes) && durationMinutes >= 1) {
        payload.estimated_duration_minutes = Math.round(durationMinutes);
      }

      // 1. Create the course
      const createRes = await api.post('/courses', payload);
      const courseId = createRes.data?.data?.course_id;

      // 2. Upload thumbnail if selected
      if (courseId && form.thumbnailFile) {
        const fd = new FormData();
        fd.append('file', form.thumbnailFile);
        await api.post(`/uploads/courses/${courseId}/thumbnail`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      // 3. Create modules and lessons
      const contentStatus = publishAfterCreate ? 'published' : 'draft';
      for (let mIdx = 0; mIdx < modules.length; mIdx += 1) {
        const mod = modules[mIdx];
        if (!mod.title.trim()) continue;

        const modRes = await api.post('/modules', {
          course_id: courseId,
          title: mod.title.trim(),
          position: mIdx + 1,
          status: contentStatus,
        });
        const createdModuleId = modRes.data?.data?.module_id;

        if (createdModuleId && Array.isArray(mod.lessons)) {
          for (let lIdx = 0; lIdx < mod.lessons.length; lIdx += 1) {
            const lessonTitle = mod.lessons[lIdx]?.trim();
            if (!lessonTitle) continue;
            await api.post('/lessons', {
              module_id: createdModuleId,
              title: lessonTitle,
              content_type: 'text',
              position: lIdx + 1,
              is_preview: mIdx === 0 && lIdx === 0,
              status: contentStatus,
            });
          }
        }
      }

      // 4. Publish course if requested
      let finalStatus = 'draft';
      if (courseId && publishAfterCreate) {
        const pubRes = await api.post(`/courses/${courseId}/publish`);
        finalStatus = pubRes.data?.data?.status || 'published';
      }

      toast.success(
        finalStatus === 'published'
          ? 'Course published.'
          : finalStatus === 'pending_review'
            ? 'Course submitted for review.'
            : 'Course saved as draft.'
      );

      setCreatedResult({
        courseId,
        title: trimmedTitle,
        status: finalStatus,
        modulesCount: modules.length,
        lessonsCount: modules.reduce((sum, m) => sum + m.lessons.length, 0),
      });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create course.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetWizard = () => {
    const defaultInst = isAdmin && instructors[0] ? String(instructors[0].user_id) : '';
    setForm(createEmptyForm(defaultInst));
    setModules([]);
    setNewObjective('');
    setNewModuleTitle('');
    setNewLessonTitles({});
    setCreatedResult(null);
    setStep(1);
  };

  if (createdResult) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-slate-200/80 bg-white p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-semibold text-slate-900">
          {createdResult.status === 'published'
            ? 'Course Published'
            : createdResult.status === 'pending_review'
              ? 'Submitted for Admin Review'
              : 'Course Draft Saved'}
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          <strong className="text-slate-800">{createdResult.title}</strong> ·{' '}
          {createdResult.modulesCount} module{createdResult.modulesCount === 1 ? '' : 's'},{' '}
          {createdResult.lessonsCount} lesson{createdResult.lessonsCount === 1 ? '' : 's'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link to={`/instructor/content?courseId=${createdResult.courseId}`}>
            <Button size="sm">
              <Layers className="h-3.5 w-3.5" /> Open Content Manager
            </Button>
          </Link>
          <Link to={isAdmin ? '/admin/courses' : '/instructor/courses'}>
            <Button variant="secondary" size="sm">
              View All Courses
            </Button>
          </Link>
          <Button variant="ghost" size="sm" onClick={handleResetWizard}>
            Create Another
          </Button>
        </div>
      </div>
    );
  }

  const selectedCategoryName =
    categories.find((c) => String(c.id) === String(form.category_id))?.name || 'General';
  const totalLessons = modules.reduce((sum, m) => sum + m.lessons.length, 0);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="New Course"
        description="Set up your course details, outline modules and lessons, and save as a draft or publish."
        actions={
          <Link to={isAdmin ? '/admin/courses' : '/instructor/courses'}>
            <Button variant="secondary" size="sm">
              Cancel
            </Button>
          </Link>
        }
      />

      {/* Stepper */}
      <div className="flex items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1.5">
        {STEPS.map((item) => {
          const active = step === item.id;
          const completed = step > item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleStepClick(item.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : completed
                    ? 'text-emerald-700 hover:bg-slate-50'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold ${
                  active
                    ? 'bg-white/20 text-white'
                    : completed
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                {completed ? '✓' : item.id}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Step 1: Course Details */}
      {step === 1 && (
        <div className="rounded-xl border border-slate-200/80 bg-white p-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <label htmlFor="course-title" className="block text-xs font-medium text-slate-700">
                  Course Title *
                </label>
                <input
                  id="course-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Modern JavaScript & DOM Projects"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-brand-600"
                />
              </div>

              {isAdmin && (
                <div>
                  <label
                    htmlFor="course-instructor"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Assigned Instructor *
                  </label>
                  <select
                    id="course-instructor"
                    value={form.instructor_id}
                    onChange={(e) => setForm({ ...form, instructor_id: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                  >
                    {instructors.length === 0 ? (
                      <option value="">No active instructors</option>
                    ) : (
                      instructors.map((inst) => (
                        <option key={inst.user_id} value={String(inst.user_id)}>
                          {formatUserName(inst)}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="course-category"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Category
                  </label>
                  <select
                    id="course-category"
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                  >
                    <option value="">General</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={String(cat.id)}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="course-level" className="block text-xs font-medium text-slate-700">
                    Difficulty Level
                  </label>
                  <select
                    id="course-level"
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="course-summary" className="block text-xs font-medium text-slate-700">
                  Short Summary
                </label>
                <input
                  id="course-summary"
                  type="text"
                  maxLength={500}
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  placeholder="Concise one-line summary displayed on catalog cards"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder-slate-400 outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label htmlFor="course-desc" className="block text-xs font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  id="course-desc"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe the scope, prerequisites, and practical outcomes of this course..."
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm placeholder-slate-400 outline-none focus:border-brand-600"
                />
              </div>

              {/* Learning Objectives (clean, instructor-authored only) */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700">
                    Learning Objectives
                  </label>
                  <span className="text-[11px] text-slate-400">Optional</span>
                </div>

                {form.objectives.length > 0 && (
                  <ul className="mt-1.5 space-y-1.5">
                    {form.objectives.map((obj, idx) => (
                      <li
                        key={`${obj}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-700"
                      >
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          {obj}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeObjective(idx)}
                          aria-label="Remove objective"
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newObjective}
                    onChange={(e) => setNewObjective(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addObjective();
                      }
                    }}
                    placeholder="What will learners be able to do after finishing?"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs placeholder-slate-400 outline-none focus:border-brand-600"
                  />
                  <Button type="button" variant="secondary" size="sm" onClick={addObjective}>
                    <Plus className="h-3.5 w-3.5" /> Add
                  </Button>
                </div>
              </div>
            </div>

            {/* Right Column: Thumbnail & Duration */}
            <div className="space-y-4 lg:col-span-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Course Thumbnail
                </label>
                <CourseThumbnailPicker
                  previewUrl={form.thumbnailPreview}
                  fileName={form.thumbnailName}
                  heightClass="h-44"
                  onSelect={({ file, fileName, previewUrl }) =>
                    setForm((prev) => ({
                      ...prev,
                      thumbnailFile: file,
                      thumbnailName: fileName,
                      thumbnailPreview: previewUrl,
                    }))
                  }
                  onClear={() =>
                    setForm((prev) => ({
                      ...prev,
                      thumbnailFile: null,
                      thumbnailName: '',
                      thumbnailPreview: '',
                    }))
                  }
                />
              </div>

              <div>
                <label
                  htmlFor="course-duration"
                  className="block text-xs font-medium text-slate-700"
                >
                  Estimated Duration (minutes)
                </label>
                <div className="relative mt-1">
                  <Clock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    id="course-duration"
                    type="number"
                    min="1"
                    value={form.estimated_duration_minutes}
                    onChange={(e) =>
                      setForm({ ...form, estimated_duration_minutes: e.target.value })
                    }
                    placeholder="e.g. 120"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm placeholder-slate-400 outline-none focus:border-brand-600"
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  Leave blank to show as self-paced.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
            <Button size="sm" onClick={() => handleStepClick(2)}>
              Continue to Curriculum <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 2: Curriculum Outline */}
      {step === 2 && (
        <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Curriculum Outline</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Add your initial modules and lessons now, or skip and build them later in Content
              Manager.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addModule();
                }
              }}
              placeholder="Enter module title (e.g. Module 1: Fundamentals)"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder-slate-400 outline-none focus:border-brand-600"
            />
            <Button type="button" size="sm" onClick={addModule}>
              <Plus className="h-3.5 w-3.5" /> Add Module
            </Button>
          </div>

          {modules.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-10 text-center">
              <BookOpen className="mx-auto h-6 w-6 text-slate-400" />
              <p className="mt-2 text-xs font-semibold text-slate-700">No modules added yet</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Type a module title above to start structuring your course, or proceed to review.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {modules.map((mod, mIdx) => (
                <div
                  key={mod.id}
                  className="space-y-2.5 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      <span className="mr-1.5 text-xs font-medium text-slate-400">
                        {mIdx + 1}.
                      </span>
                      {mod.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeModule(mod.id)}
                      aria-label="Remove module"
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {mod.lessons.length > 0 && (
                    <ul className="space-y-1.5">
                      {mod.lessons.map((lesson, idx) => (
                        <li
                          key={`${mod.id}-${idx}`}
                          className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-white px-3 py-1.5 text-xs text-slate-700"
                        >
                          <span>
                            {idx + 1}. {lesson}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeLessonFromModule(mod.id, idx)}
                            aria-label="Remove lesson"
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newLessonTitles[mod.id] || ''}
                      onChange={(e) =>
                        setNewLessonTitles((prev) => ({ ...prev, [mod.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addLessonToModule(mod.id);
                        }
                      }}
                      placeholder="Add a lesson to this module..."
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs placeholder-slate-400 outline-none focus:border-brand-600"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => addLessonToModule(mod.id)}
                    >
                      <Plus className="h-3 w-3" /> Lesson
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between border-t border-slate-100 pt-4">
            <Button variant="secondary" size="sm" onClick={() => setStep(1)}>
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Details
            </Button>
            <Button size="sm" onClick={() => setStep(3)}>
              Review Course <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Step 3: Review & Save */}
      {step === 3 && (
        <div className="space-y-5 rounded-xl border border-slate-200/80 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge color="blue">{selectedCategoryName}</Badge>
                <Badge color="slate">{formatLevel(form.level)}</Badge>
              </div>
              <h2 className="mt-2 text-base font-semibold text-slate-900">
                {form.title.trim() || 'Untitled Course'}
              </h2>
              {(form.description || form.short_description) && (
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {form.description || form.short_description}
                </p>
              )}
            </div>

            {form.thumbnailPreview && (
              <img
                src={form.thumbnailPreview}
                alt="Course thumbnail"
                className="h-20 w-32 rounded-lg border border-slate-200 object-cover"
              />
            )}
          </div>

          <dl className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs tabular-nums">
            <div>
              <dt className="text-slate-500">Duration</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {Number(form.estimated_duration_minutes) > 0
                  ? `${form.estimated_duration_minutes} min`
                  : 'Self-paced'}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Modules</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{modules.length}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Lessons</dt>
              <dd className="mt-0.5 font-semibold text-slate-900">{totalLessons}</dd>
            </div>
          </dl>

          {form.objectives.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-700">
                Learning Objectives ({form.objectives.length})
              </p>
              <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                {form.objectives.map((obj, idx) => (
                  <li key={`${obj}-${idx}`} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {modules.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-700">Curriculum Summary</p>
              <div className="mt-1.5 space-y-1.5">
                {modules.map((mod, idx) => (
                  <div
                    key={mod.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200/70 bg-slate-50/50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-800">
                      {idx + 1}. {mod.title}
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {mod.lessons.length} lesson{mod.lessons.length === 1 ? '' : 's'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4">
            <Button variant="secondary" size="sm" disabled={submitting} onClick={() => setStep(2)}>
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Curriculum
            </Button>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={submitting}
                onClick={() => handleCreateCourse(false)}
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save as Draft
              </Button>
              <Button size="sm" disabled={submitting} onClick={() => handleCreateCourse(true)}>
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Publish Course
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}