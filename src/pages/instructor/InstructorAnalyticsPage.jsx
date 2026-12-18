import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  RefreshCw,
  Download,
  BarChart3,
  TrendingUp,
  BookOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button, PageHeader } from '../../components/common/UI';
import { SkeletonLine } from '../../components/common/Skeleton';

const BAR_COLORS = ['#2563eb', '#10b981', '#4f46e5', '#f59e0b', '#0284c7'];

const PERIOD_OPTIONS = [
  { id: 'all', label: 'All Time' },
  { id: '6m', label: 'Last 6 Months' },
  { id: '30d', label: 'Last 30 Days' },
];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export default function InstructorAnalyticsPage() {
  const toast = useToast();

  const [period, setPeriod] = useState('all'); // '30d' | '6m' | 'all'
  const [courseFilter, setCourseFilter] = useState('all');
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(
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

        const batches = await Promise.all(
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

        setEnrollments(batches.flat());
      } catch (err) {
        const msg = extractApiError(err, 'Failed to load analytics data.');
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
    loadAnalytics();
  }, [loadAnalytics]);

  const filteredEnrollments = useMemo(() => {
    const now = Date.now();
    const cutoffDays = period === '30d' ? 30 : period === '6m' ? 180 : null;
    const cutoffMs = cutoffDays ? now - cutoffDays * 24 * 60 * 60 * 1000 : null;

    return enrollments.filter((e) => {
      if (courseFilter !== 'all' && String(e.course_id) !== String(courseFilter)) {
        return false;
      }
      if (cutoffMs !== null) {
        const t = new Date(e.enrolled_at || 0).getTime();
        if (Number.isNaN(t) || t < cutoffMs) return false;
      }
      return true;
    });
  }, [enrollments, period, courseFilter]);

  const totalEnrollments = filteredEnrollments.length;
  const completedCount = filteredEnrollments.filter((e) => e.status === 'completed').length;
  const inProgressCount = filteredEnrollments.filter(
    (e) => e.status !== 'completed' && Number(e.progress_percent || 0) > 0
  ).length;
  const notStartedCount = Math.max(0, totalEnrollments - completedCount - inProgressCount);

  const completionRate =
    totalEnrollments > 0 ? Math.round((completedCount / totalEnrollments) * 100) : 0;
  const avgProgress =
    totalEnrollments > 0
      ? Math.round(
          filteredEnrollments.reduce((sum, e) => sum + Number(e.progress_percent || 0), 0) /
            totalEnrollments
        )
      : 0;

  // 1. Enrollment Trend: automatically uses Daily view when data spans a single month or 30d window
  const enrollmentTrend = useMemo(() => {
    const valid = filteredEnrollments
      .map((e) => ({ ...e, _date: new Date(e.enrolled_at) }))
      .filter((e) => !Number.isNaN(e._date.getTime()))
      .sort((a, b) => a._date - b._date);

    if (valid.length === 0) {
      return { data: [], granularity: 'monthly' };
    }

    const distinctMonths = new Set(
      valid.map((e) => `${e._date.getFullYear()}-${e._date.getMonth()}`)
    );
    const useDaily = period === '30d' || distinctMonths.size <= 1;

    const map = new Map();
    valid.forEach((e) => {
      const label = useDaily
        ? e._date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : e._date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      map.set(label, (map.get(label) || 0) + 1);
    });

    return {
      granularity: useDaily ? 'daily' : 'monthly',
      data: Array.from(map.entries()).map(([label, count]) => ({
        label,
        enrollments: count,
      })),
    };
  }, [filteredEnrollments, period]);

  // 2. Completion Breakdown Donut
  const completionBreakdown = useMemo(() => {
    const denom = Math.max(1, totalEnrollments);
    return [
      {
        name: 'Completed',
        count: completedCount,
        value: Math.round((completedCount / denom) * 100),
        color: '#10b981',
      },
      {
        name: 'In Progress',
        count: inProgressCount,
        value: Math.round((inProgressCount / denom) * 100),
        color: '#2563eb',
      },
      {
        name: 'Not Started',
        count: notStartedCount,
        value: Math.round((notStartedCount / denom) * 100),
        color: '#cbd5e1',
      },
    ];
  }, [totalEnrollments, completedCount, inProgressCount, notStartedCount]);

  // 3. Progress Distribution Bar Chart
  const progressDistribution = useMemo(() => {
    const buckets = [
      { range: '0–25%', count: 0 },
      { range: '26–50%', count: 0 },
      { range: '51–75%', count: 0 },
      { range: '76–99%', count: 0 },
      { range: '100%', count: 0 },
    ];

    filteredEnrollments.forEach((e) => {
      const p = Number(e.progress_percent || 0);
      if (p >= 100) buckets[4].count += 1;
      else if (p >= 76) buckets[3].count += 1;
      else if (p >= 51) buckets[2].count += 1;
      else if (p >= 26) buckets[1].count += 1;
      else buckets[0].count += 1;
    });

    return buckets;
  }, [filteredEnrollments]);

  // 4. Course Comparison
  const courseComparison = useMemo(() => {
    const byCourse = new Map();
    filteredEnrollments.forEach((e) => {
      const list = byCourse.get(e.course_id) || [];
      list.push(e);
      byCourse.set(e.course_id, list);
    });

    const visibleCourses =
      courseFilter === 'all'
        ? courses
        : courses.filter((c) => String(c.course_id) === String(courseFilter));

    const ranked = visibleCourses
      .map((c, idx) => {
        const list = byCourse.get(c.course_id) || [];
        const count = list.length;
        const avg =
          count > 0
            ? Math.round(list.reduce((sum, e) => sum + Number(e.progress_percent || 0), 0) / count)
            : 0;
        return {
          course_id: c.course_id,
          title: c.title,
          count,
          avgProgress: avg,
          color: BAR_COLORS[idx % BAR_COLORS.length],
        };
      })
      .sort((a, b) => b.count - a.count || b.avgProgress - a.avgProgress)
      .slice(0, 6);

    const maxCount = Math.max(1, ...ranked.map((r) => r.count));
    return ranked.map((r) => ({
      ...r,
      barWidth: Math.round((r.count / maxCount) * 100),
      share: totalEnrollments > 0 ? Math.round((r.count / totalEnrollments) * 100) : 0,
    }));
  }, [courses, courseFilter, filteredEnrollments, totalEnrollments]);

  const handleExportReport = () => {
    if (courseComparison.length === 0) return;
    const headers = ['Course', 'Enrollments', 'Share (%)', 'Avg. Progress (%)'];
    const rows = courseComparison.map((c) => [c.title, c.count, c.share, c.avgProgress]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `course-analytics-${period}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Analytics report exported.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Analytics"
        description="Inspect enrollment trends, learner progression brackets, and completion breakdown."
        actions={
          <>
            {courseComparison.length > 0 && (
              <Button variant="secondary" size="sm" onClick={handleExportReport}>
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadAnalytics({ silent: true })}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>
          </>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter Toolbar + Compact Scoped Metrics Strip */}
      <div className="rounded-xl border border-slate-200/80 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex rounded-lg border border-slate-200/90 bg-slate-50 p-0.5 text-xs font-medium">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`rounded-md px-3 py-1 transition cursor-pointer ${
                  period === opt.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter analytics by course"
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-600 focus:bg-white"
          >
            <option value="all">All Courses ({courses.length})</option>
            {courses.map((c) => (
              <option key={c.course_id} value={String(c.course_id)}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <dl className="grid grid-cols-2 divide-y divide-slate-100 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-4 py-3">
            <dt className="text-[11px] text-slate-500">Enrollments in Range</dt>
            <dd className="mt-0.5 text-base font-semibold text-slate-900 tabular-nums">
              {totalEnrollments.toLocaleString()}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-[11px] text-slate-500">Active / In Progress</dt>
            <dd className="mt-0.5 text-base font-semibold text-brand-600 tabular-nums">
              {inProgressCount.toLocaleString()}
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-[11px] text-slate-500">Completion Rate</dt>
            <dd className="mt-0.5 text-base font-semibold text-emerald-600 tabular-nums">
              {completionRate}%
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="text-[11px] text-slate-500">Avg. Progress</dt>
            <dd className="mt-0.5 text-base font-semibold text-slate-900 tabular-nums">
              {avgProgress}%
            </dd>
          </div>
        </dl>
      </div>

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
            <SkeletonLine className="h-4 w-36" />
            <SkeletonLine className="mt-4 h-60 w-full" />
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
            <SkeletonLine className="h-4 w-44" />
            <SkeletonLine className="mt-4 h-60 w-full" />
          </div>
        </div>
      ) : (
        <>
          {/* Row 1: Enrollment Trend & Completion Donut */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Enrollment Trend</h2>
                  <p className="text-[11px] text-slate-500">
                    {enrollmentTrend.granularity === 'daily' ? 'Daily' : 'Monthly'} enrollments
                    matching the selected filter
                  </p>
                </div>
                {enrollmentTrend.data.length > 0 && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium capitalize text-slate-600">
                    {enrollmentTrend.granularity}
                  </span>
                )}
              </div>

              {enrollmentTrend.data.length === 0 ? (
                <div className="mt-4 flex h-60 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 text-center">
                  <TrendingUp className="h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-700">
                    No enrollment trend data yet
                  </p>
                  <p className="mt-0.5 max-w-xs text-[11px] text-slate-500">
                    Enrollment trends will appear automatically as students join your courses.
                  </p>
                </div>
              ) : enrollmentTrend.data.length === 1 ? (
                /* Avoid a single floating dot when only one date bucket exists */
                <div className="mt-4 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={enrollmentTrend.data}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#f8fafc' }}
                        formatter={(val) => [Number(val).toLocaleString(), 'Enrollments']}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="enrollments" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="mt-4 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={enrollmentTrend.data}
                      margin={{ top: 8, right: 12, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="enrollFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        formatter={(val) => [Number(val).toLocaleString(), 'Enrollments']}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="enrollments"
                        stroke="#2563eb"
                        strokeWidth={2}
                        dot={{ r: 3, fill: '#2563eb', strokeWidth: 0 }}
                        activeDot={{ r: 5 }}
                        fill="url(#enrollFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
              <h2 className="text-sm font-semibold text-slate-900">Completion Breakdown</h2>
              <p className="text-[11px] text-slate-500">
                Learner status across {totalEnrollments.toLocaleString()} enrollment
                {totalEnrollments === 1 ? '' : 's'}
              </p>

              <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
                <div className="relative h-48 w-48 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={
                          totalEnrollments > 0
                            ? completionBreakdown
                            : [{ name: 'No enrollments', count: 1, color: '#e2e8f0' }]
                        }
                        dataKey="count"
                        nameKey="name"
                        innerRadius={54}
                        outerRadius={76}
                        paddingAngle={totalEnrollments > 0 ? 3 : 0}
                        stroke="none"
                      >
                        {(totalEnrollments > 0
                          ? completionBreakdown
                          : [{ name: 'No enrollments', count: 1, color: '#e2e8f0' }]
                        ).map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      {totalEnrollments > 0 && <Tooltip />}
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-lg font-semibold text-slate-900 tabular-nums">
                      {totalEnrollments}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">Total</span>
                  </div>
                </div>

                <ul className="w-full space-y-3 text-xs">
                  {completionBreakdown.map((item) => (
                    <li key={item.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {item.count}{' '}
                        <span className="font-normal text-slate-400">({item.value}%)</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {/* Row 2: Progress Distribution & Course Comparison */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-7">
              <h2 className="text-sm font-semibold text-slate-900">Progress Distribution</h2>
              <p className="text-[11px] text-slate-500">
                Enrollments grouped by completion percentage bracket
              </p>

              {totalEnrollments === 0 ? (
                <div className="mt-4 flex h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 text-center">
                  <BarChart3 className="h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-700">
                    No learner progress recorded yet
                  </p>
                  <p className="mt-0.5 max-w-xs text-[11px] text-slate-500">
                    Distribution bars will populate as learners complete lessons in your courses.
                  </p>
                </div>
              ) : (
                <div className="mt-4 h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={progressDistribution}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="range"
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#f8fafc' }}
                        formatter={(val) => [Number(val).toLocaleString(), 'Learners']}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={42} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Course Breakdown</h2>
                  <p className="text-[11px] text-slate-500">
                    Enrollments and average progress per course
                  </p>
                </div>
                <Link
                  to="/instructor/courses"
                  className="text-xs font-medium text-brand-600 hover:underline"
                >
                  Courses →
                </Link>
              </div>

              {courseComparison.length === 0 ? (
                <div className="mt-6 flex flex-col items-center justify-center py-8 text-center">
                  <BookOpen className="h-6 w-6 text-slate-400" />
                  <p className="mt-2 text-xs text-slate-500">No courses available.</p>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {courseComparison.map((course) => (
                    <div key={course.course_id}>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <Link
                          to={`/instructor/content?courseId=${course.course_id}`}
                          className="truncate font-semibold text-slate-800 hover:text-brand-600"
                        >
                          {course.title}
                        </Link>
                        <span className="shrink-0 text-[11px] text-slate-500 tabular-nums">
                          <strong className="text-slate-800">{course.count}</strong> enrolled ·{' '}
                          {course.avgProgress}% avg
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${course.count > 0 ? Math.max(8, course.barWidth) : 0}%`,
                            backgroundColor: course.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}