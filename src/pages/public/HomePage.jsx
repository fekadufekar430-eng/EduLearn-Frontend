import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Code2,
  Award,
  BookOpen,
  ArrowRight,
  FolderTree,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchCategories, fetchCourses } from '../../services/catalogApi';
import CourseCard from '../../components/common/CourseCard';
import { Button, EmptyState } from '../../components/common/UI';
import { CourseCardSkeleton, SkeletonLine } from '../../components/common/Skeleton';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=2000&q=90';

const HIGHLIGHTS = [
  {
    icon: BookOpen,
    title: 'Structured Curriculum',
    description: 'Progress through modular lessons with practical examples and clear milestones.',
  },
  {
    icon: Code2,
    title: 'Browser Code Sandbox',
    description: 'Write and execute HTML, CSS, and JavaScript with instant console output and checks.',
  },
  {
    icon: Award,
    title: 'Verifiable Certificates',
    description: 'Complete final assessments to earn downloadable PDF certificates with QR verification.',
  },
];

const HERO_PILLARS = [
  'Interactive lessons',
  'Live in-browser sandbox',
  'QR-verified certificates',
];

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const [categories, setCategories] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchCategories().catch(() => []),
      fetchCourses({ limit: 8 }).catch(() => ({ items: [] })),
    ])
      .then(([cats, courseData]) => {
        if (!active) return;
        setCategories(cats.filter((c) => c.isActive !== false).slice(0, 6));
        setCourses(Array.isArray(courseData?.items) ? courseData.items : []);
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const dashboardPath = user?.role ? `/${user.role}` : '/student';
  const dashboardLabel = user?.role === 'student' ? 'My Learning' : 'Go to Dashboard';

  return (
    <div>
      {/* Focused Static Hero with Directional Gradient Scrim */}
      <section className="relative flex min-h-120 w-full items-center overflow-hidden bg-navy-950 sm:min-h-136">
        <img
          src={HERO_IMAGE}
          alt="Developer laptop workspace with live code"
          className="absolute inset-0 h-full w-full object-cover object-right brightness-105 contrast-105"
        />

        {/* Directional Scrim: strong dark behind left copy, clear & vivid image on the right */}
        <div
          className="absolute inset-0 bg-linear-to-r from-navy-950/92 via-navy-950/60 via-48% to-navy-950/10"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-navy-950/50 to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-xl text-left">
            <h1 className="text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-5xl">
              Learn by writing and running real code
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-200 sm:text-base">
              Master web engineering through structured lessons, an in-browser code sandbox, and
              verified completion certificates.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/courses">
                <Button size="lg">
                  Explore Courses <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              {isAuthenticated ? (
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-navy-950/50 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-xs transition hover:bg-navy-950/75"
                >
                  {dashboardLabel}
                </Link>
              ) : (
                <Link
                  to="/playground"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-navy-950/50 px-5 py-2.5 text-sm font-medium text-white backdrop-blur-xs transition hover:bg-navy-950/75"
                >
                  <Code2 className="h-4 w-4" /> Try Playground
                </Link>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
              {HERO_PILLARS.map((label) => (
                <span key={label} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-400" />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Categories</h2>
          <Link to="/categories" className="text-xs font-medium text-brand-600 hover:underline">
            View all →
          </Link>
        </div>

        {loadingCatalog ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-4"
              >
                <SkeletonLine className="h-4 w-3/4" />
                <SkeletonLine className="h-3 w-1/2" />
              </div>
            ))}
          </div>
        ) : categories.length > 0 ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/courses?category=${encodeURIComponent(cat.slug || cat.id)}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 transition-colors hover:border-slate-300"
              >
                <FolderTree className="h-4 w-4 text-slate-400 transition-colors group-hover:text-brand-600" />
                <div className="mt-3">
                  <h3 className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-600">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                      {cat.description}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      {/* Featured Courses */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Featured Courses</h2>
          <Link to="/courses" className="text-xs font-medium text-brand-600 hover:underline">
            Browse catalog →
          </Link>
        </div>

        <div className="mt-5">
          {loadingCatalog ? (
            <CourseCardSkeleton count={4} />
          ) : courses.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No published courses yet"
              description="Published courses will appear here automatically."
              action={
                <Link to="/playground">
                  <Button variant="secondary" size="sm">
                    Open Code Playground
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Platform Highlights */}
      <section className="border-t border-slate-200/80 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-3">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200/80 bg-surface p-5"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}