import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Clock,
  Users,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  Lock,
  Award,
  ArrowLeft,
  Loader2,
  BookOpen,
  ClipboardList,
  ArrowRight,
} from 'lucide-react';
import { fetchCourseWithCurriculum } from '../../services/catalogApi';
import api, { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Badge, Button, EmptyState } from '../../components/common/UI';
import { SkeletonLine } from '../../components/common/Skeleton';

export default function CourseDetailsPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState('');

  const [enrollment, setEnrollment] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const [openModules, setOpenModules] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFoundError('');

    const loadCourse = fetchCourseWithCurriculum(courseId);
    const loadEnrollment =
      user?.role === 'student'
        ? api.get('/learning/enrollments/me').catch(() => ({ data: { data: [] } }))
        : Promise.resolve({ data: { data: [] } });

    Promise.all([loadCourse, loadEnrollment])
      .then(([courseData, enrollRes]) => {
        if (!active) return;
        setCourse(courseData);
        setOpenModules(
          courseData.modules.reduce((acc, mod) => ({ ...acc, [mod.id]: true }), {})
        );

        const list = Array.isArray(enrollRes.data?.data) ? enrollRes.data.data : [];
        const match = list.find((e) => Number(e.course_id) === Number(courseData.id));
        setEnrollment(match || null);
      })
      .catch((err) => {
        if (!active) return;
        setNotFoundError(extractApiError(err, 'Course not found or unavailable.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [courseId, user?.role]);

  const toggleModule = (id) => {
    setOpenModules((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role !== 'student') {
      toast.info('Only student accounts enroll. Staff can open lessons directly.');
      return;
    }

    setEnrolling(true);
    try {
      const res = await api.post(`/learning/courses/${course.id}/enroll`);
      setEnrollment(res.data?.data || { course_id: course.id, status: 'active' });
      toast.success(`Enrolled in "${course.title}".`);
    } catch (err) {
      if (err?.response?.status === 409) {
        setEnrollment({ course_id: course.id, status: 'active' });
        toast.info('You are already enrolled in this course.');
      } else {
        toast.error(extractApiError(err, 'Failed to enroll in this course.'));
      }
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div className="bg-navy-900 py-10">
          <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
            <SkeletonLine className="h-3 w-28 bg-slate-700" />
            <SkeletonLine className="h-8 w-2/3 bg-slate-700" />
            <SkeletonLine className="h-4 w-1/2 bg-slate-700" />
          </div>
        </div>
        <div className="mx-auto max-w-7xl space-y-4 px-4 py-10 sm:px-6 lg:px-8">
          <SkeletonLine className="h-32 w-full" />
          <SkeletonLine className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (notFoundError || !course) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          icon={BookOpen}
          title="Course unavailable"
          description={notFoundError || 'This course could not be found.'}
          action={
            <Link to="/courses">
              <Button size="sm">Back to Catalog</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const isEnrolled = Boolean(enrollment);
  const isStaff = user?.role === 'admin' || user?.role === 'instructor';
  const canStudyAll = isEnrolled || isStaff;
  const firstLessonId = enrollment?.last_lesson_id || course.modules[0]?.lessons[0]?.id || null;
  const totalLessons = course.modules.reduce((sum, m) => sum + (m.lessons?.length || 0), 0);
  const publishedQuizzes = (course.quizzes || []).filter(
    (q) => isStaff || q.status === 'published'
  );

  return (
    <div>
      {/* Course Header */}
      <section className="border-b border-slate-800 bg-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Catalog
          </Link>

          <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <Badge color="blue">{course.category}</Badge>
                <Badge color="slate" className="bg-white/10 text-slate-200 ring-white/15">
                  {course.level}
                </Badge>
              </div>

              <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">
                {course.title}
              </h1>

              {course.description && (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                  {course.description}
                </p>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-5 text-xs text-slate-300 tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-slate-400" />
                  {course.studentsCount.toLocaleString()} enrolled
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {course.duration}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                  {course.modules.length} module{course.modules.length === 1 ? '' : 's'} ·{' '}
                  {totalLessons} lesson{totalLessons === 1 ? '' : 's'}
                </span>
              </div>

              <div className="mt-5 flex items-center gap-2.5">
                <img
                  src={course.instructor.avatar}
                  alt={course.instructor.name}
                  className="h-8 w-8 rounded-full border border-white/15 bg-slate-800 object-cover"
                />
                <div className="text-xs">
                  <p className="font-medium text-white">{course.instructor.name}</p>
                  <p className="text-[11px] text-slate-400">{course.instructor.title}</p>
                </div>
              </div>
            </div>

            {/* Enrollment Action Card */}
            <div className="rounded-xl border border-slate-200/90 bg-white p-5 text-slate-900 lg:col-span-4">
              {course.thumbnailUrl ? (
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  className="h-36 w-full rounded-lg border border-slate-100 object-cover"
                />
              ) : (
                <div
                  className={`flex h-28 items-center justify-center rounded-lg text-2xl font-bold ${course.badgeBg}`}
                >
                  {course.badgeText}
                </div>
              )}

              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  Browser sandbox &amp; coding exercises
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  Assessments &amp; progress tracking
                </li>
                <li className="flex items-center gap-2">
                  <Award className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                  Verifiable PDF completion certificate
                </li>
              </ul>

              {isEnrolled ? (
                <div className="mt-5 space-y-2.5">
                  <div className="rounded-lg border border-emerald-200/80 bg-emerald-50 px-3 py-2 text-center text-xs font-medium text-emerald-800 tabular-nums">
                    Enrolled · {Math.round(Number(enrollment?.progress_percent || 0))}% complete
                  </div>
                  {firstLessonId && (
                    <Link to={`/learn/${course.id}/lesson/${firstLessonId}`} className="block">
                      <Button className="w-full">
                        Continue Learning <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                </div>
              ) : isStaff ? (
                <div className="mt-5 space-y-2">
                  {firstLessonId && (
                    <Link to={`/learn/${course.id}/lesson/${firstLessonId}`} className="block">
                      <Button className="w-full">
                        Preview Course <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                  <Link to={`/instructor/content?courseId=${course.id}`} className="block">
                    <Button variant="secondary" className="w-full">
                      Manage Content
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="mt-5 space-y-2">
                  <Button onClick={handleEnroll} disabled={enrolling} className="w-full">
                    {enrolling ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Enrolling...
                      </>
                    ) : (
                      'Enroll — Free'
                    )}
                  </Button>
                  {firstLessonId && (
                    <Link to={`/learn/${course.id}/lesson/${firstLessonId}`} className="block">
                      <Button variant="secondary" className="w-full">
                        Preview first lesson
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-8">
          {/* Objectives */}
          {course.objectives.length > 0 && (
            <section className="rounded-xl border border-slate-200/80 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">What you&apos;ll learn</h2>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {course.objectives.map((obj, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{obj}</span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Curriculum */}
          <section className="rounded-xl border border-slate-200/80 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Curriculum</h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {course.modules.length} modules · {totalLessons} lessons
              </span>
            </div>

            {course.modules.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                No published modules yet for this course.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {course.modules.map((mod) => {
                  const isOpen = Boolean(openModules[mod.id]);
                  return (
                    <div
                      key={mod.id}
                      className="overflow-hidden rounded-lg border border-slate-200/80"
                    >
                      <button
                        type="button"
                        onClick={() => toggleModule(mod.id)}
                        className="flex w-full items-center justify-between bg-slate-50/80 px-4 py-3 text-left transition hover:bg-slate-100/80 cursor-pointer"
                      >
                        <span className="text-xs font-semibold text-slate-900">{mod.title}</span>
                        <div className="flex items-center gap-2.5 text-[11px] text-slate-500 tabular-nums">
                          <span>{mod.lessons.length} lessons</span>
                          {isOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <ul className="divide-y divide-slate-100 bg-white">
                          {mod.lessons.length === 0 ? (
                            <li className="px-4 py-3 text-xs text-slate-400">
                              No published lessons in this module.
                            </li>
                          ) : (
                            mod.lessons.map((lesson) => {
                              const canAccess = canStudyAll || lesson.isPreview;
                              return (
                                <li
                                  key={lesson.id}
                                  className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                                >
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    {canAccess ? (
                                      <PlayCircle className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                                    ) : (
                                      <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                    )}
                                    {canAccess ? (
                                      <Link
                                        to={`/learn/${course.id}/lesson/${lesson.id}`}
                                        className="truncate font-medium text-slate-800 hover:text-brand-600"
                                      >
                                        {lesson.title}
                                      </Link>
                                    ) : (
                                      <span className="truncate text-slate-500">
                                        {lesson.title}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex shrink-0 items-center gap-2">
                                    {lesson.isPreview && !isEnrolled && (
                                      <Badge color="blue">Preview</Badge>
                                    )}
                                    <span className="text-[11px] text-slate-400 tabular-nums">
                                      {lesson.duration}
                                    </span>
                                  </div>
                                </li>
                              );
                            })
                          )}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Course Quizzes */}
          {publishedQuizzes.length > 0 && (
            <section className="rounded-xl border border-slate-200/80 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Assessments</h2>
              <ul className="mt-3 divide-y divide-slate-100">
                {publishedQuizzes.map((qz) => (
                  <li
                    key={qz.quiz_id}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <ClipboardList className="h-4 w-4 shrink-0 text-slate-400" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-slate-900">{qz.title}</span>
                          {Boolean(qz.is_final_assessment) && (
                            <Badge color="blue">Final</Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Pass {Number(qz.passing_percentage || 60)}%
                          {qz.time_limit_minutes ? ` · ${qz.time_limit_minutes} min` : ''}
                        </p>
                      </div>
                    </div>

                    {canStudyAll ? (
                      <Link to={`/quiz/${qz.quiz_id}`}>
                        <Button variant="secondary" size="sm">
                          {isStaff ? 'Inspect' : 'Open Quiz'}
                        </Button>
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                        <Lock className="h-3 w-3" /> Enroll to take
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}