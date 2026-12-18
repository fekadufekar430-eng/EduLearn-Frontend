import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Menu,
  X,
  ArrowLeft,
  FileCode,
  FileText,
  Download,
  Loader2,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { fetchCourseWithCurriculum } from '../../services/catalogApi';
import api, { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatMinutes } from '../../utils/formatters';
import CodeSandbox from '../../components/editor/CodeSandbox';
import AiTutorDrawer from '../../components/ai/AiTutorDrawer';
import { Badge, Button, EmptyState } from '../../components/common/UI';

export default function TutorialWorkspacePage() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('lesson'); // 'lesson' | 'editor' | 'exercise'

  const [course, setCourse] = useState(null);
  const [lesson, setLesson] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [completedIds, setCompletedIds] = useState([]);
  const [progressPercent, setProgressPercent] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [savingProgress, setSavingProgress] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [selectedExample, setSelectedExample] = useState(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [sandboxCode, setSandboxCode] = useState({ html: '', css: '', js: '' });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');

    const loadAll = async () => {
      try {
        const [courseData, lessonRes] = await Promise.all([
          fetchCourseWithCurriculum(courseId),
          api.get(`/lessons/${lessonId}`),
        ]);

        if (!active) return;

        const lessonData = lessonRes.data?.data || null;
        setCourse(courseData);
        setLesson(lessonData);
        setSelectedExample(lessonData?.examples?.[0] || null);

        if (user?.role === 'student') {
          try {
            const myEnrollRes = await api.get('/learning/enrollments/me');
            const list = Array.isArray(myEnrollRes.data?.data) ? myEnrollRes.data.data : [];
            const match = list.find((e) => Number(e.course_id) === Number(courseData.id));

            if (match && active) {
              const detailRes = await api.get(`/learning/enrollments/${match.enrollment_id}`);
              const detail = detailRes.data?.data;
              if (detail && active) {
                setEnrollment(detail);
                setProgressPercent(Number(detail.progress_percent || 0));
                const done = (detail.lessons || [])
                  .filter((l) => l.progress_status === 'completed')
                  .map((l) => Number(l.lesson_id));
                setCompletedIds(done);
              }
            }
          } catch {
            // Preview lessons remain accessible without enrollment
          }
        }
      } catch (err) {
        if (!active) return;
        setLoadError(extractApiError(err, 'Unable to load this lesson. Enroll to access it.'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAll();

    return () => {
      active = false;
    };
  }, [courseId, lessonId, user?.role]);

  const activeHtml = useMemo(() => {
    if (!lesson) return '';
    return (
      selectedExample?.html_code ||
      `<h2>${lesson.title}</h2>\n<p>Edit this code and press Run or Ctrl+Enter.</p>`
    );
  }, [selectedExample, lesson]);

  const activeCss = useMemo(() => {
    if (!lesson) return '';
    return (
      selectedExample?.css_code ||
      `h2 { color: #2563eb; margin: 0 0 8px; } p { color: #475569; }`
    );
  }, [selectedExample, lesson]);

  const activeJs = useMemo(() => {
    if (!lesson) return '';
    return (
      selectedExample?.js_code ||
      `console.log('Practicing: ${lesson.title.replace(/'/g, "\\'")}');`
    );
  }, [selectedExample, lesson]);

  // Keep AI Tutor code context synced whenever lesson or selected example changes
  useEffect(() => {
    setSandboxCode({ html: activeHtml, css: activeCss, js: activeJs });
  }, [activeHtml, activeCss, activeJs]);

  const allLessons = useMemo(() => {
    if (!course) return [];
    return course.modules.flatMap((mod) =>
      mod.lessons.map((l) => ({ ...l, moduleTitle: mod.title }))
    );
  }, [course]);

  const currentIndex = allLessons.findIndex((l) => Number(l.id) === Number(lessonId));
  const currentLessonMeta = allLessons[currentIndex] || null;
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < allLessons.length - 1
      ? allLessons[currentIndex + 1]
      : null;

  const isCompleted = completedIds.includes(Number(lessonId));

  const handleMarkCompleted = async () => {
    if (!enrollment?.enrollment_id || isCompleted) return;

    setSavingProgress(true);
    try {
      const res = await api.put(
        `/learning/enrollments/${enrollment.enrollment_id}/lessons/${lessonId}/progress`,
        { status: 'completed' }
      );
      const data = res.data?.data;
      setCompletedIds((prev) =>
        prev.includes(Number(lessonId)) ? prev : [...prev, Number(lessonId)]
      );
      if (data?.progress_percent !== undefined) {
        setProgressPercent(Number(data.progress_percent));
      }
      toast.success('Lesson marked as completed.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save lesson progress.'));
    } finally {
      setSavingProgress(false);
    }
  };

  const handleDownloadMaterial = async (material) => {
    if (!material) return;

    if (material.file_url && !material.download_url?.startsWith('/api/learning/materials/')) {
      window.open(material.file_url, '_blank', 'noopener,noreferrer');
      return;
    }

    setDownloadingId(material.material_id);
    try {
      const res = await api.get(`/learning/materials/${material.material_id}/download`);
      const url = res.data?.data?.download_url;
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        toast.error('Download link is unavailable.');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Could not download this material.'));
    } finally {
      setDownloadingId(null);
    }
  };

  const goToLesson = (id) => {
    setActiveTab('lesson');
    setSidebarOpen(false);
    navigate(`/learn/${courseId}/lesson/${id}`);
  };

  const openExampleInEditor = (example) => {
    setSelectedExample(example);
    setActiveTab('editor');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface text-xs text-slate-500">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
        Loading workspace...
      </div>
    );
  }

  if (loadError || !lesson || !course) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-4">
        <div className="w-full max-w-md">
          <EmptyState
            icon={BookOpen}
            title="Lesson unavailable"
            description={loadError || 'Enroll in this course to access this lesson.'}
            action={
              <Link to={`/courses/${courseId}`}>
                <Button size="sm">Back to Course</Button>
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-surface">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Curriculum Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-68 flex-col border-r border-slate-800 bg-navy-900 text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
          <Link
            to={`/courses/${course.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Course Overview
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Course Progress */}
        <div className="border-b border-white/10 p-4">
          <h2 className="truncate text-sm font-semibold text-white">{course.title}</h2>
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400 tabular-nums">
            <span>Progress</span>
            <span className="font-medium text-emerald-400">{Math.round(progressPercent)}%</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${Math.min(100, progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Module & Lesson List */}
        <nav className="flex-1 space-y-4 overflow-y-auto p-3">
          {course.modules.map((mod) => (
            <div key={mod.id}>
              <p className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {mod.title}
              </p>
              <ul className="mt-1 space-y-0.5">
                {mod.lessons.map((item) => {
                  const active = Number(item.id) === Number(lessonId);
                  const done = completedIds.includes(Number(item.id));
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => goToLesson(item.id)}
                        className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-brand-600 text-white'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            done ? 'text-emerald-400' : active ? 'text-blue-200' : 'text-slate-600'
                          }`}
                        />
                        <span className="truncate">{item.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Topbar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open curriculum"
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-[11px] text-slate-400">
                {currentLessonMeta?.moduleTitle || course.title}
              </p>
              <h1 className="truncate text-sm font-semibold text-slate-900">{lesson.title}</h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setAiOpen(true)}>
              <Sparkles className="h-3.5 w-3.5 text-brand-600" />
              <span className="hidden sm:inline">Ask AI</span>
            </Button>

            {enrollment?.enrollment_id && (
              <Button
                variant={isCompleted ? 'secondary' : 'primary'}
                size="sm"
                disabled={isCompleted || savingProgress}
                onClick={handleMarkCompleted}
              >
                {savingProgress ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${isCompleted ? 'text-emerald-600' : ''}`}
                  />
                )}
                {isCompleted ? 'Completed' : savingProgress ? 'Saving...' : 'Mark Complete'}
              </Button>
            )}
          </div>
        </header>

        {/* Workspace Mode Tabs */}
        <div className="border-b border-slate-200/80 bg-white px-4 sm:px-6">
          <div className="flex gap-5 text-xs font-medium">
            {[
              { id: 'lesson', label: 'Lesson', icon: BookOpen },
              { id: 'editor', label: 'Code Sandbox', icon: Code2 },
              {
                id: 'exercise',
                label: `Exercises (${lesson.exercises?.length || 0})`,
                icon: FileCode,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 border-b-2 py-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'border-brand-600 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">
          {activeTab === 'lesson' && (
            <div className="space-y-5">
              <article className="rounded-xl border border-slate-200/80 bg-white p-6">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge color="slate">{formatMinutes(lesson.estimated_minutes)}</Badge>
                  <Badge color="slate">{lesson.content_type || 'text'}</Badge>
                  {isCompleted && <Badge color="green">Completed</Badge>}
                </div>

                {lesson.video_url && (
                  <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                    <a
                      href={lesson.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:underline"
                    >
                      Open lesson video <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}

                {lesson.content_html ? (
                  <div
                    className="prose prose-sm prose-slate mt-5 max-w-none leading-7 text-slate-700"
                    dangerouslySetInnerHTML={{ __html: lesson.content_html }}
                  />
                ) : (
                  <p className="mt-4 text-xs text-slate-500">
                    No written content has been added to this lesson yet.
                  </p>
                )}
              </article>

              {/* Runnable Examples */}
              {Array.isArray(lesson.examples) && lesson.examples.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900">Code Examples</h2>
                  {lesson.examples.map((ex) => (
                    <div
                      key={ex.example_id}
                      className="overflow-hidden rounded-xl border border-slate-800 bg-navy-950 text-white"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-navy-900 px-4 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-100">{ex.title}</p>
                          {ex.description && (
                            <p className="truncate text-[11px] text-slate-400">{ex.description}</p>
                          )}
                        </div>
                        {ex.is_runnable !== 0 && (
                          <Button size="sm" onClick={() => openExampleInEditor(ex)}>
                            Open in Sandbox
                          </Button>
                        )}
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-slate-200">
                        {[
                          ex.html_code ? `<!-- HTML -->\n${ex.html_code}` : '',
                          ex.css_code ? `/* CSS */\n${ex.css_code}` : '',
                          ex.js_code ? `// JavaScript\n${ex.js_code}` : '',
                        ]
                          .filter(Boolean)
                          .join('\n\n')}
                      </pre>
                    </div>
                  ))}
                </section>
              )}

              {/* Downloadable Materials */}
              {Array.isArray(lesson.materials) && lesson.materials.length > 0 && (
                <section className="rounded-xl border border-slate-200/80 bg-white p-5">
                  <h2 className="text-sm font-semibold text-slate-900">Materials</h2>
                  <ul className="mt-3 divide-y divide-slate-100">
                    {lesson.materials.map((mat) => (
                      <li
                        key={mat.material_id}
                        className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-medium text-slate-900">{mat.title}</p>
                            <p className="text-[11px] text-slate-500">
                              {mat.material_type}
                              {mat.file_size_bytes
                                ? ` · ${(mat.file_size_bytes / 1024).toFixed(0)} KB`
                                : ''}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={downloadingId === mat.material_id}
                          onClick={() => handleDownloadMaterial(mat)}
                        >
                          {downloadingId === mat.material_id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          Download
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {activeTab === 'editor' && (
            <CodeSandbox
              key={selectedExample?.example_id || lesson.lesson_id}
              initialHtml={activeHtml}
              initialCss={activeCss}
              initialJs={activeJs}
              onCodeChange={setSandboxCode}
              height="480px"
            />
          )}

          {activeTab === 'exercise' && (
            <div className="space-y-3">
              {!lesson.exercises || lesson.exercises.length === 0 ? (
                <EmptyState
                  icon={FileCode}
                  title="No exercises for this lesson"
                  description="Use the Code Sandbox tab to practice what you learned."
                  action={
                    <Button variant="secondary" size="sm" onClick={() => setActiveTab('editor')}>
                      Open Code Sandbox
                    </Button>
                  }
                />
              ) : (
                lesson.exercises.map((ex) => (
                  <div
                    key={ex.exercise_id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-slate-300"
                  >
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-slate-900">{ex.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {ex.instructions}
                      </p>
                      <p className="mt-2 text-[11px] text-slate-400 tabular-nums">
                        Max {ex.max_score} pts · Passing {ex.passing_score} pts
                      </p>
                    </div>
                    <Link to={`/exercise/${ex.exercise_id}`}>
                      <Button size="sm">Open Exercise</Button>
                    </Link>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Previous / Next Navigation */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200/80 pt-5">
            {prevLesson ? (
              <Button variant="secondary" size="sm" onClick={() => goToLesson(prevLesson.id)}>
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="max-w-44 truncate">{prevLesson.title}</span>
              </Button>
            ) : (
              <div />
            )}

            {nextLesson ? (
              <Button size="sm" onClick={() => goToLesson(nextLesson.id)}>
                <span className="max-w-44 truncate">{nextLesson.title}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Link to={`/courses/${course.id}`}>
                <Button variant="secondary" size="sm">
                  Back to Course
                </Button>
              </Link>
            )}
          </div>
        </main>
      </div>

      {/* Context-Aware Lesson AI Tutor */}
      <AiTutorDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        mode="lesson"
        subtitle={lesson.title}
        context={{
          courseId: Number(course.id),
          lessonId: Number(lesson.lesson_id),
          code: sandboxCode,
        }}
      />
    </div>
  );
}