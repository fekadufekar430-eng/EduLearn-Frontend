import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink, Layers, Plus, CheckCircle2, Mail } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatLevel, formatMinutes } from '../../utils/formatters';
import AccountProfileView from '../../components/account/AccountProfileView';
import { Button, Badge } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import { SkeletonLine } from '../../components/common/Skeleton';

export default function InstructorProfilePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    api
      .get('/courses/mine', { params: { limit: 50 } })
      .then((res) => {
        if (!active) return;
        const items = Array.isArray(res.data?.data?.items) ? res.data.data.items : [];
        setCourses(items);
      })
      .catch(() => {
        // Non-blocking portfolio list
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const publishedCourses = courses.filter((c) => c.status === 'published');

  return (
    <AccountProfileView title="Profile" roleLabel={isAdmin ? 'Administrator' : 'Instructor'}>
      {/* Account Verification Summary */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
              user?.email_verified
                ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                : 'border-amber-200 bg-amber-50 text-amber-600'
            }`}
          >
            {user?.email_verified ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">Account Verification</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {user?.email_verified
                ? isAdmin
                  ? `${user.email} is verified with full administrative and teaching access.`
                  : `${user.email} is verified and ready for teaching and publishing.`
                : `${user?.email} has not been verified yet. Confirm your email from Settings.`}
            </p>
          </div>
        </div>

        <Badge color={user?.email_verified ? 'green' : 'yellow'}>
          {user?.email_verified ? 'Verified' : 'Unverified'}
        </Badge>
      </section>

      {/* Portfolio / Platform Courses */}
      <section className="rounded-xl border border-slate-200/80 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {isAdmin ? `Platform Courses (${courses.length})` : `Teaching Portfolio (${courses.length})`}
            </h2>
            <p className="text-[11px] text-slate-500">
              {isAdmin
                ? `${publishedCourses.length} published course${publishedCourses.length === 1 ? '' : 's'} accessible across the platform`
                : `${publishedCourses.length} published course${publishedCourses.length === 1 ? '' : 's'} visible under your instructor profile`}
            </p>
          </div>
          <Link
            to={isAdmin ? '/admin/courses' : '/instructor/courses'}
            className="text-xs font-medium text-brand-600 hover:underline"
          >
            Manage courses →
          </Link>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            <SkeletonLine className="h-12 w-full" />
            <SkeletonLine className="h-12 w-full" />
          </div>
        ) : courses.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
            <BookOpen className="h-6 w-6 text-slate-400" />
            <p className="mt-2 text-xs font-semibold text-slate-700">No courses published yet</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Courses you create will appear here as part of your teaching portfolio.
            </p>
            <Link to="/instructor/courses/new" className="mt-3">
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" /> New Course
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {courses.map((course) => (
              <div
                key={course.course_id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-xs font-semibold text-slate-900">{course.title}</p>
                    <StatusBadge status={course.status} />
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {course.category_name || 'General'} · {formatLevel(course.level)} ·{' '}
                    {formatMinutes(course.estimated_duration_minutes)}
                    {isAdmin && course.instructor_name ? ` · by ${course.instructor_name}` : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <Link
                    to={`/instructor/content?courseId=${course.course_id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Layers className="h-3 w-3 text-slate-400" /> Content
                  </Link>
                  {course.status === 'published' && (
                    <Link
                      to={`/courses/${course.course_id}`}
                      title="Open public course page"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-brand-600"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AccountProfileView>
  );
}