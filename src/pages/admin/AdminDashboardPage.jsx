import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BookOpen,
  UserCheck,
  Flag,
  Layers,
  Award,
  ArrowRight,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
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
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  formatActionLabel,
  formatEntityLabel,
  formatRelativeShort,
} from '../../utils/formatters';
import { StatCard, PageHeader, Button, Badge } from '../../components/common/UI';
import { StatCardSkeleton, SkeletonLine } from '../../components/common/Skeleton';

const BAR_COLORS = ['#2563eb', '#4f46e5', '#0284c7', '#0ea5e9', '#10b981', '#f59e0b'];

function getAuditBadgeColor(action = '') {
  const normalized = String(action).toLowerCase();
  if (
    normalized.includes('revoke') ||
    normalized.includes('suspend') ||
    normalized.includes('delete') ||
    normalized.includes('reject') ||
    normalized.includes('remove')
  ) {
    return 'red';
  }
  if (normalized.includes('publish') || normalized.includes('approve')) {
    return 'green';
  }
  if (normalized.includes('create') || normalized.includes('register')) {
    return 'blue';
  }
  if (normalized.includes('moderate') || normalized.includes('report') || normalized.includes('role')) {
    return 'yellow';
  }
  return 'slate';
}

export default function AdminDashboardPage() {
  const toast = useToast();
  const [dashboardData, setDashboardData] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [dashRes, logsRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/audit-logs', { params: { limit: 8 } }).catch(() => ({ data: { data: [] } })),
        ]);

        setDashboardData(dashRes.data?.data || {});
        const rawLogs = logsRes.data?.data;
        setRecentLogs(Array.isArray(rawLogs) ? rawLogs.slice(0, 8) : []);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load dashboard overview.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const users = dashboardData?.users || {};
  const courses = dashboardData?.courses || {};
  const lessons = dashboardData?.lessons || {};
  const enrollments = dashboardData?.enrollments || {};
  const certificates = dashboardData?.certificates || {};
  const reports = dashboardData?.reports || {};

  const totalUsers = Number(users.total_users || 0);
  const studentsCount = Number(users.students || 0);
  const instructorsCount = Number(users.instructors || 0);
  const totalCourses = Number(courses.total_courses || 0);
  const publishedCourses = Number(courses.published_courses || 0);
  const pendingCourses = Number(courses.pending_courses || 0);
  const totalLessons = Number(lessons.total_lessons || 0);
  const totalEnrollments = Number(enrollments.total_enrollments || 0);
  const completedEnrollments = Number(enrollments.completed_enrollments || 0);
  const certificatesCount = Number(certificates.certificates_issued || 0);
  const openReports = Number(reports.open_reports || 0);
  const attentionTotal = openReports + pendingCourses;

  const publishRate = totalCourses > 0 ? Math.round((publishedCourses / totalCourses) * 100) : 0;
  const completionRate =
    totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0;
  const avgLessonsPerCourse = totalCourses > 0 ? (totalLessons / totalCourses).toFixed(1) : '0.0';

  const chartData = [
    { name: 'Students', count: studentsCount },
    { name: 'Instructors', count: instructorsCount },
    { name: 'Courses', count: totalCourses },
    { name: 'Lessons', count: totalLessons },
    { name: 'Enrollments', count: totalEnrollments },
    { name: 'Certificates', count: certificatesCount },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Overview"
        description="Real-time governance metrics, moderation queues, and administrative activity."
        actions={
          <>
            {!loading && (
              <Link
                to={openReports > 0 ? '/admin/reports' : '/admin/courses'}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  attentionTotal > 0
                    ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100/70'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/60'
                }`}
              >
                {attentionTotal > 0 ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{attentionTotal} pending review</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>All queues clear</span>
                  </>
                )}
              </Link>
            )}

            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadOverview({ silent: true })}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>
          </>
        }
      />

      {loading ? (
        <div className="space-y-5">
          <StatCardSkeleton count={4} />
          <div className="grid gap-5 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
              <SkeletonLine className="h-4 w-36" />
              <SkeletonLine className="mt-4 h-60 w-full" />
            </div>
            <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-4">
              <SkeletonLine className="h-4 w-28" />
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
              icon={Users}
              tone="brand"
              title="Total Users"
              value={totalUsers.toLocaleString()}
              subtitle={`${studentsCount} students · ${instructorsCount} instructors`}
              to="/admin/users"
            />
            <StatCard
              icon={BookOpen}
              tone="default"
              title="Courses & Content"
              value={totalCourses.toLocaleString()}
              badge={totalCourses > 0 ? <Badge color="blue">{publishRate}% live</Badge> : null}
              subtitle={`${publishedCourses} published · ${totalLessons} lessons`}
              to="/admin/courses"
            />
            <StatCard
              icon={UserCheck}
              tone="success"
              title="Enrollments"
              value={totalEnrollments.toLocaleString()}
              badge={
                totalEnrollments > 0 ? <Badge color="green">{completionRate}% done</Badge> : null
              }
              subtitle={`${completedEnrollments} completed · ${certificatesCount} certs`}
              to="/admin/certificates"
            />
            <StatCard
              icon={Flag}
              tone={attentionTotal > 0 ? 'warning' : 'success'}
              title="Needs Attention"
              value={attentionTotal.toLocaleString()}
              badge={
                attentionTotal > 0 ? (
                  <Badge color="yellow">Action needed</Badge>
                ) : (
                  <Badge color="green">All clear</Badge>
                )
              }
              subtitle={`${pendingCourses} courses · ${openReports} reports`}
              to={openReports > 0 ? '/admin/reports' : '/admin/courses'}
            />
          </div>

          {/* Analytics Chart + Governance & Workspace Queue */}
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Platform Distribution</h2>
                    <p className="text-[11px] text-slate-500">
                      Live database totals across core entities
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live data
                  </span>
                </div>

                <div className="mt-5 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis
                        dataKey="name"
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
                        formatter={(val) => [Number(val).toLocaleString(), 'Total']}
                        contentStyle={{
                          borderRadius: '10px',
                          border: '1px solid #e2e8f0',
                          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={40}>
                        {chartData.map((entry, idx) => (
                          <Cell key={entry.name} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Compact Health Ratios Strip */}
              <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
                <div>
                  <p className="text-[11px] text-slate-500">Published Rate</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {publishRate}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Completion Rate</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {completionRate}%
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">Avg. Lessons / Course</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                    {avgLessonsPerCourse}
                  </p>
                </div>
              </div>
            </section>

            {/* Right Column: Moderation Queue + Workspace Preview */}
            <div className="flex flex-col gap-5 lg:col-span-4">
              <section className="rounded-xl border border-slate-200/80 bg-white p-5">
                <h2 className="text-sm font-semibold text-slate-900">Moderation &amp; Governance</h2>
                <div className="mt-3 divide-y divide-slate-100">
                  <Link
                    to="/admin/courses"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <BookOpen className="h-4 w-4 text-slate-400" />
                      Course Approvals
                    </span>
                    <span className="flex items-center gap-2">
                      {pendingCourses > 0 ? (
                        <Badge color="yellow">{pendingCourses}</Badge>
                      ) : (
                        <span className="text-[11px] text-emerald-600">Clear</span>
                      )}
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>

                  <Link
                    to="/admin/reports"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <Flag className="h-4 w-4 text-slate-400" />
                      Open Content Reports
                    </span>
                    <span className="flex items-center gap-2">
                      {openReports > 0 ? (
                        <Badge color="red">{openReports}</Badge>
                      ) : (
                        <span className="text-[11px] text-emerald-600">Clear</span>
                      )}
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>

                  <Link
                    to="/admin/users"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <Users className="h-4 w-4 text-slate-400" />
                      User Directory
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-slate-400 tabular-nums">{totalUsers}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>

                  <Link
                    to="/admin/categories"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <Layers className="h-4 w-4 text-slate-400" />
                      Categories
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  </Link>

                  <Link
                    to="/admin/certificates"
                    className="flex items-center justify-between py-2.5 text-xs font-medium text-slate-700 transition hover:text-brand-600"
                  >
                    <span className="flex items-center gap-2.5">
                      <Award className="h-4 w-4 text-slate-400" />
                      Issued Certificates
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-slate-400 tabular-nums">{certificatesCount}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </Link>
                </div>
              </section>

              {/* Workspace Access Card (clean alternative to 19-link sidebar) */}
              <section className="rounded-xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-brand-600" />
                  <h3 className="text-xs font-semibold text-slate-900">Workspace Preview</h3>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Test teaching tools or experience the platform as a learner.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Link
                    to="/instructor"
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
                  >
                    <GraduationCap className="h-3.5 w-3.5 text-brand-600" />
                    <span>Instructor</span>
                  </Link>
                  <Link
                    to="/student"
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
                  >
                    <LayoutDashboard className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Student</span>
                  </Link>
                </div>
              </section>
            </div>
          </div>

          {/* Enterprise Audit Log */}
          <section className="rounded-xl border border-slate-200/80 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Recent Audit Log</h2>
                <p className="text-[11px] text-slate-500">
                  Latest administrative and content governance actions
                </p>
              </div>
              <Link
                to="/admin/settings"
                className="text-xs font-medium text-brand-600 hover:underline"
              >
                View all →
              </Link>
            </div>

            {recentLogs.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-slate-400">
                No administrative actions recorded yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentLogs.map((log) => {
                  const badgeColor = getAuditBadgeColor(log.action);
                  const entityLabel = log.entity_type
                    ? formatEntityLabel(log.entity_type, log.entity_id)
                    : '';

                  return (
                    <div
                      key={log.log_id}
                      className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs transition hover:bg-slate-50/70"
                    >
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <Badge color={badgeColor}>{formatActionLabel(log.action)}</Badge>

                        {entityLabel && (
                          <span className="font-medium text-slate-800">{entityLabel}</span>
                        )}

                        {log.entity_title && (
                          <span className="max-w-xs truncate text-slate-500">
                            — {log.entity_title}
                          </span>
                        )}

                        <span className="text-[11px] text-slate-400">
                          by <span className="font-medium text-slate-600">{log.actor_name || 'System'}</span>
                        </span>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                        <Clock className="h-3 w-3" />
                        {formatRelativeShort(log.created_at)}
                      </span>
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