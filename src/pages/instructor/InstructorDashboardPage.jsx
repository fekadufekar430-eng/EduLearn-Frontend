import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Users,
  TrendingUp,
  Award,
  Plus,
  UserPlus,
  CheckCircle2,
  BarChart3,
  Layers,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  Clock,
  FileEdit,
  Hourglass,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';
import { formatRelativeShort } from '../../utils/formatters';
import { StatCard, PageHeader, Button, Badge, EmptyState } from '../../components/common/UI';
import { StatCardSkeleton, SkeletonLine } from '../../components/common/Skeleton';

const BAR_COLORS = ['#2563eb', '#4f46e5', '#0284c7', '#0ea5e9', '#10b981', '#f59e0b'];

const COURSE_STATUS_META = {
  published: { label: 'Published', color: 'green' },
  pending_review: { label: 'Pending Review', color: 'yellow' },
  draft: { label: 'Draft', color: 'slate' },
  archived: { label: 'Archived', color: 'red' },
};

function formatStudentName(item) {
  if (item.display_name) return item.display_name;
  const full = `${item.first_name || ''} ${item.last_name || ''}`.trim();
  return full || item.email || 'Student';
}

function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function truncateLabel(text = '', max = 16) {
  const clean = String(text).trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export default function InstructorDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';

  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [chartMetric, setChartMetric] = useState('enrollments'); // 'enrollments' | 'progress'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const courseRes = await api.get('/courses/mine', { params: { limit: 100 } });
        const courseItems = Array.isArray(courseRes.data?.data?.items)
          ? courseRes.data.data.items
          : [];
        setCourses(courseItems);

        const enrollmentBatches = await Promise.all(
          courseItems.map(async (course) => {
            try {
              const res = await api.get(`/learning/courses/${course.course_id}/enrollments`, {
                params: { limit: 100 },
              });
              const items = Array.isArray(res.data?.data?.items) ? res.data.data.items : [];
              return items.map((enr) => ({
                ...enr,
                course_id: course.course_id,
                course_title: course.title,
              }));
            } catch {
              return [];
            }
          })
        );

        const allEnrollments = enrollmentBatches
          .flat()
          .sort(
            (a, b) =>
              new Date(b.last_accessed_at || b.enrolled_at || 0) -
              new Date(a.last_accessed_at || a.enrolled_at || 0)
          );
        setEnrollments(allEnrollments);
      } catch (err) {
        const msg = extractApiError(err, 'Failed to load instructor dashboard data.');
        setError(msg);
        if (silent) toast.error(msg);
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

  // Derived metrics & per-course performance breakdown
  const stats = useMemo(() => {
    const totalCourses = courses.length;
    const publishedCourses = courses.filter((c) => c.status === 'published').length;
    const pendingCourses = courses.filter((c) => c.status === 'pending_review').length;
    const draftCourses = courses.filter((c) => c.status === 'draft').length;

    const totalEnrollments = enrollments.length;
    const uniqueStudentsCount = new Set(enrollments.map((e) => e.student_id)).size;
    const completedCount = enrollments.filter((e) => e.status === 'completed').length;
    const activeCount = Math.max(0, totalEnrollments - completedCount);

    const avgProgress =
      totalEnrollments > 0
        ? Math.round(
            enrollments.reduce((sum, e) => sum + Number(e.progress_percent || 0), 0) /
              totalEnrollments
          )
        : 0;
    const completionRate =
      totalEnrollments > 0 ? Math.round((completedCount / totalEnrollments) * 100) : 0;
    const publishRate = totalCourses > 0 ? Math.round((publishedCourses / totalCourses) * 100) : 0;
    const avgLearnersPerCourse =
      publishedCourses > 0 ? (totalEnrollments / publishedCourses).toFixed(1) : '0.0';

    // Map enrollments by course_id
    const byCourse = new Map();
    for (const enr of enrollments) {
      const list = byCourse.get(enr.course_id) || [];
      list.push(enr);
      byCourse.set(enr.course_id, list);
    }

    const enrichedCourses = courses.map((course) => {
      const list = byCourse.get(course.course_id) || [];
      const count = list.length;
      const done = list.filter((e) => e.status === 'completed').length;
      const avgProg =
        count > 0
          ? Math.round(list.reduce((sum, e) => sum + Number(e.progress_percent || 0), 0) / count)
          : 0;

      return {
        ...course,
        enrollmentsCount: count,
        completedCount: done,
        avgProgress: avgProg,
      };
    });

    const chartData = [...enrichedCourses]
      .sort((a, b) => b.enrollmentsCount - a.enrollmentsCount || b.avgProgress - a.avgProgress)
      .slice(0, 6)
      .map((c) => ({
        shortName: truncateLabel(c.title, 18),
        fullName: c.title,
        enrollments: c.enrollmentsCount,
        progress: c.avgProgress,
      }));

    return {
      totalCourses,
      publishedCourses,
      pendingCourses,
      draftCourses,
      totalEnrollments,
      uniqueStudentsCount,
      completedCount,
      activeCount,
      avgProgress,
      completionRate,
      publishRate,
      avgLearnersPerCourse,
      enrichedCourses,
      chartData,
    };
  }, [courses, enrollments]);

  const recentActivity = enrollments.slice(0, 6);
  const topCourses = stats.enrichedCourses.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAdmin ? 'Teaching Overview' : 'Instructor Overview'}
        description={
          isAdmin
            ? 'Cross-platform course catalog, publishing pipeline, and learner engagement.'
            : `Welcome back, ${user?.name || 'Instructor'}. Monitor course performance, publishing status, and learner progress.`
        }
        actions={
          <>
            {!loading && stats.totalCourses > 0 && (
              <Link
                to="/instructor/courses"
                className={`hidden items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition sm:inline-flex ${
                  stats.pendingCourses > 0
                    ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/70'
                    : stats.draftCourses > 0
                      ? 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/60'
                }`}
              >
                {stats.pendingCourses > 0 ? (
                  <>
                    <Hourglass className="h-3.5 w-3.5" />
                    <span>{stats.pendingCourses} pending review</span>
                  </>
                ) : stats.draftCourses > 0 ? (
                  <>
                    <FileEdit className="h-3.5 w-3.5" />
                    <span>
                      {stats.draftCourses} draft{stats.draftCourses === 1 ? '' : 's'}
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>All courses live</span>
                  </>
                )}
              </Link>
            )}

            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadDashboard({ silent: true })}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>

            <Link to="/instructor/courses/new">
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" /> Add Course
              </Button>
            </Link>
          </>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-5">
          <StatCardSkeleton count={4} />
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
              <SkeletonLine className="h-4 w-40" />
              <SkeletonLine className="mt-4 h-60 w-full" />
            </div>
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-4">
              <SkeletonLine className="h-4 w-32" />
              <SkeletonLine className="h-11 w-full" />
              <SkeletonLine className="h-11 w-full" />
              <SkeletonLine className="h-11 w-full" />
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
              title="Courses"
              value={stats.totalCourses.toLocaleString()}
              badge={
                stats.totalCourses > 0 ? (
                  <Badge color="blue">{stats.publishRate}% live</Badge>
                ) : null
              }
              subtitle={`${stats.publishedCourses} published · ${stats.draftCourses} draft · ${stats.pendingCourses} pending`}
              to="/instructor/courses"
            />
            <StatCard
              icon={Users}
              tone="success"
              title="Unique Learners"
              value={stats.uniqueStudentsCount.toLocaleString()}
              subtitle={`${stats.totalEnrollments} total enrollment${stats.totalEnrollments === 1 ? '' : 's'}`}
              to="/instructor/students"
            />
            <StatCard
              icon={TrendingUp}
              tone="default"
              title="Avg. Progress"
              value={`${stats.avgProgress}%`}
              subtitle={`${stats.activeCount} active · ${stats.completedCount} completed`}
              to="/instructor/analytics"
            />
            <StatCard
              icon={Award}
              tone={stats.completionRate >= 50 ? 'success' : 'warning'}
              title="Completion Rate"
              value={`${stats.completionRate}%`}
              badge={
                stats.completedCount > 0 ? (
                  <Badge color="green">{stats.completedCount} done</Badge>
                ) : null
              }
              subtitle="Learners who finished all lessons"
              to="/instructor/analytics"
            />
          </div>

          {/* Analytics Chart + Publishing Pipeline */}
          <div className="grid gap-5 lg:grid-cols-12">
            {/* Left: Course Performance Chart */}
            <section className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Course Performance</h2>
                    <p className="text-[11px] text-slate-500">
                      {chartMetric === 'enrollments'
                        ? 'Enrollments per course (top 6)'
                        : 'Average learner completion progress per course'}
                    </p>
                  </div>

                  {/* Metric Switcher */}
                  <div className="inline-flex rounded-lg border border-slate-200/90 bg-slate-50 p-0.5 text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() => setChartMetric('enrollments')}
                      className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                        chartMetric === 'enrollments'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Enrollments
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMetric('progress')}
                      className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                        chartMetric === 'progress'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Progress %
                    </button>
                  </div>
                </div>

                {stats.chartData.length === 0 ? (
                  <div className="mt-6 flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 text-center">
                    <BookOpen className="h-6 w-6 text-slate-400" />
                    <p className="mt-2 text-xs font-semibold text-slate-700">No courses created yet</p>
                    <p className="mt-0.5 max-w-xs text-[11px] text-slate-500">
                      Create your first course to visualize enrollments and learner progress here.
                    </p>
                    <Link to="/instructor/courses/new" className="mt-3">
                      <Button size="sm">
                        <Plus className="h-3.5 w-3.5" /> Create Course
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="mt-5 h-60">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={stats.chartData}
                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis
                          dataKey="shortName"
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          domain={chartMetric === 'progress' ? [0, 100] : [0, 'auto']}
                          tick={{ fontSize: 11, fill: '#64748b' }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          cursor={{ fill: '#f8fafc' }}
                          labelFormatter={(_, payload) =>
                            payload?.[0]?.payload?.fullName || ''
                          }
                          formatter={(val) =>
                            chartMetric === 'progress'
                              ? [`${val}%`, 'Avg. Progress']
                              : [Number(val).toLocaleString(), 'Enrollments']
                          }
                          contentStyle={{
                            borderRadius: '10px',
                            border: '1px solid #e2e8f0',
                            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey={chartMetric} radius={[6, 6, 0, 0]} maxBarSize={42}>
                          {stats.chartData.map((entry, idx) => (
                            <Cell
                              key={entry.fullName}
                              fill={BAR_COLORS[idx % BAR_COLORS.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Compact Teaching Ratios Strip */}
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
                <div>
                  <p className="text-[11px] text-slate-500">Published Catalog</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {stats.publishedCourses}/{stats.totalCourses}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Avg. Learners / Course</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {stats.avgLearnersPerCourse}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Active Learners</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {stats.activeCount}
                  </p>
                </div>
              </div>
            </section>

            {/* Right: Publishing Pipeline & Studio Tools */}
            <div className="flex flex-col gap-5 lg:col-span-4">
              <section className="rounded-xl border border-slate-200/80 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Publishing Pipeline</h2>
                <div className="mt-3 divide-y divide-slate-100">
                  <Link
                    to="/instructor/courses"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      Published Courses
                    </span>
                    <span className="flex items-center gap-2">
                      <Badge color="green">{stats.publishedCourses}</Badge>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>

                  <Link
                    to="/instructor/courses"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <Hourglass className="h-4 w-4 text-amber-500" />
                      Pending Admin Review
                    </span>
                    <span className="flex items-center gap-2">
                      {stats.pendingCourses > 0 ? (
                        <Badge color="yellow">{stats.pendingCourses}</Badge>
                      ) : (
                        <span className="text-[11px] text-slate-400">None</span>
                      )}
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>

                  <Link
                    to="/instructor/courses"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <FileEdit className="h-4 w-4 text-slate-400" />
                      Drafts in Progress
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-slate-500 tabular-nums">{stats.draftCourses}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>

                  <Link
                    to="/instructor/students"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <Users className="h-4 w-4 text-slate-400" />
                      Enrolled Students
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-slate-500 tabular-nums">
                        {stats.uniqueStudentsCount}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>
                </div>
              </section>

              {/* Compact Studio Tools Card */}
              <section className="rounded-xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-brand-600" />
                  <h3 className="text-xs font-semibold text-slate-900">Creator Studio Tools</h3>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Manage modules, interactive code exercises, quizzes, and course insights.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link
                    to="/instructor/content"
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
                  >
                    <Layers className="h-3.5 w-3.5 text-brand-600" />
                    <span>Content</span>
                  </Link>
                  <Link
                    to="/instructor/analytics"
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Analytics</span>
                  </Link>
                </div>
              </section>
            </div>
          </div>

          {/* My Courses Snapshot */}
          <section className="rounded-xl border border-slate-200/80 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {isAdmin ? 'Platform Courses Snapshot' : 'Your Courses'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Quick overview of publishing status, enrollments, and average completion
                </p>
              </div>
              <Link
                to="/instructor/courses"
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                Manage all →
              </Link>
            </div>

            {topCourses.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={BookOpen}
                  title="No courses yet"
                  description="Start by creating your first structured course with lessons, interactive code examples, and quizzes."
                  action={
                    <Link to="/instructor/courses/new">
                      <Button size="sm">
                        <Plus className="h-3.5 w-3.5" /> Add First Course
                      </Button>
                    </Link>
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {topCourses.map((course) => {
                  const statusMeta =
                    COURSE_STATUS_META[course.status] || {
                      label: course.status || 'Draft',
                      color: 'slate',
                    };

                  return (
                    <div
                      key={course.course_id}
                      className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-slate-50/70"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to="/instructor/content"
                            className="truncate text-xs font-semibold text-slate-900 hover:text-brand-600"
                          >
                            {course.title}
                          </Link>
                          <Badge color={statusMeta.color}>{statusMeta.label}</Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {course.level ? `${course.level} · ` : ''}
                          {course.enrollmentsCount} learner{course.enrollmentsCount === 1 ? '' : 's'}
                          {course.completedCount > 0 ? ` · ${course.completedCount} completed` : ''}
                        </p>
                      </div>

                      {/* Mini Progress Bar */}
                      <div className="hidden w-36 items-center gap-2 sm:flex">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-600 transition-all"
                            style={{ width: `${course.avgProgress}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-[11px] font-medium text-slate-600 tabular-nums">
                          {course.avgProgress}%
                        </span>
                      </div>

                      {/* Quick Row Actions */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Link
                          to="/instructor/content"
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                          Edit Content
                        </Link>
                        {course.status === 'published' && (
                          <Link
                            to={`/courses/${course.course_id}`}
                            title="View public course page"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-brand-600"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Learner Activity */}
          <section className="rounded-xl border border-slate-200/80 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Recent Learner Activity</h2>
                <p className="text-[11px] text-slate-500">
                  Latest enrollments and course completions across your catalog
                </p>
              </div>
              <Link
                to="/instructor/students"
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                View all students →
              </Link>
            </div>

            {recentActivity.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <p className="text-xs font-medium text-slate-700">No learner activity yet</p>
                <p className="mx-auto mt-1 max-w-md text-[11px] text-slate-500">
                  {stats.totalCourses === 0
                    ? 'Create and publish a course to start tracking student enrollments and progress here.'
                    : stats.publishedCourses === 0
                      ? 'Your courses are not published yet. Submit a draft for review so students can enroll.'
                      : 'Your courses are live in the catalog. Enrollments and progress milestones will appear here as learners join.'}
                </p>
                <div className="mt-3">
                  {stats.totalCourses === 0 ? (
                    <Link to="/instructor/courses/new">
                      <Button size="sm" variant="secondary">
                        <Plus className="h-3.5 w-3.5" /> Add Course
                      </Button>
                    </Link>
                  ) : stats.publishedCourses === 0 ? (
                    <Link to="/instructor/courses">
                      <Button size="sm" variant="secondary">
                        Manage Drafts
                      </Button>
                    </Link>
                  ) : (
                    <Link to="/courses">
                      <Button size="sm" variant="secondary">
                        View Public Catalog <ExternalLink className="h-3 w-3" />
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentActivity.map((item) => {
                  const isCompleted = item.status === 'completed';
                  const studentName = formatStudentName(item);
                  const pct = Math.round(Number(item.progress_percent || 0));

                  return (
                    <div
                      key={item.enrollment_id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-xs transition hover:bg-slate-50/70"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                            isCompleted
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-blue-50 text-brand-600 ring-1 ring-blue-200'
                          }`}
                        >
                          {getInitials(studentName)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-slate-800">
                            <span className="font-semibold text-slate-900">{studentName}</span>{' '}
                            <span className="text-slate-500">
                              {isCompleted ? 'completed' : 'is enrolled in'}
                            </span>{' '}
                            <span className="font-medium text-slate-800">{item.course_title}</span>
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Progress: <span className="font-medium text-slate-700">{pct}%</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <Badge color={isCompleted ? 'green' : 'blue'}>
                          {isCompleted ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Completed
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3 w-3" /> Active
                            </>
                          )}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                          <Clock className="h-3 w-3" />
                          {formatRelativeShort(item.last_accessed_at || item.enrolled_at)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}