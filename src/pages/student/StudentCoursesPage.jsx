import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, BookOpen, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import { formatLevel } from '../../utils/formatters';
import { Badge, Button, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import { SkeletonLine } from '../../components/common/Skeleton';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'not_started', label: 'Not Started' },
  { key: 'completed', label: 'Completed' },
];

function getEnrollmentStage(item) {
  const pct = Math.min(100, Math.round(Number(item.progress_percent || 0)));
  if (item.status === 'completed' || pct >= 100) {
    return { key: 'completed', pct: 100, cta: 'Review', order: 2 };
  }
  if (pct > 0 || item.last_lesson_id) {
    return { key: 'in_progress', pct, cta: 'Continue', order: 0 };
  }
  return { key: 'not_started', pct: 0, cta: 'Start', order: 1 };
}

export default function StudentCoursesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';
  const toast = useToast();

  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [statusFilter, setStatusFilter] = useState('all');

  const loadEnrollments = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await api.get('/learning/enrollments/me');
        setEnrollments(Array.isArray(res.data?.data) ? res.data.data : []);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load enrolled courses.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadEnrollments();
  }, [loadEnrollments]);

  const statusCounts = useMemo(() => {
    const counts = { all: enrollments.length, in_progress: 0, not_started: 0, completed: 0 };
    enrollments.forEach((item) => {
      counts[getEnrollmentStage(item).key] += 1;
    });
    return counts;
  }, [enrollments]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return enrollments
      .filter((item) => {
        const matchSearch =
          !q ||
          (item.course_title || '').toLowerCase().includes(q) ||
          (item.last_lesson_title || '').toLowerCase().includes(q);
        const stageKey = getEnrollmentStage(item).key;
        const matchStatus = statusFilter === 'all' || stageKey === statusFilter;
        return matchSearch && matchStatus;
      })
      .sort((a, b) => getEnrollmentStage(a).order - getEnrollmentStage(b).order);
  }, [enrollments, debouncedSearch, statusFilter]);

  const hasActiveFilters = Boolean(search.trim() || statusFilter !== 'all');

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Courses"
        description={
          isAdmin
            ? 'Courses enrolled under your administrator account in Student Preview.'
            : 'Track your course progress, resume lessons, and review completed courses.'
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadEnrollments({ silent: true })}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>
            <Link to="/courses">
              <Button size="sm">Browse Catalog</Button>
            </Link>
          </>
        }
      />

      {/* Unified Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            const count = statusCounts[tab.key] || 0;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search enrolled courses..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-8 text-xs text-slate-800 outline-none transition focus:border-brand-600 focus:bg-white"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Course List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center"
            >
              <SkeletonLine className="h-20 w-full rounded-lg sm:w-32" />
              <div className="flex-1 space-y-2">
                <SkeletonLine className="h-4 w-1/2" />
                <SkeletonLine className="h-2 w-2/3" />
                <SkeletonLine className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={enrollments.length === 0 ? 'No enrolled courses yet' : 'No matching courses'}
          description={
            enrollments.length === 0
              ? 'Explore the course catalog and enroll to start learning.'
              : 'No courses match your current search or status filter.'
          }
          action={
            enrollments.length === 0 ? (
              <Link to="/courses">
                <Button size="sm">Explore Catalog</Button>
              </Link>
            ) : hasActiveFilters ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
              >
                Clear filters
              </Button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const stage = getEnrollmentStage(item);
            const targetUrl = item.last_lesson_id
              ? `/learn/${item.course_id}/lesson/${item.last_lesson_id}`
              : `/courses/${item.course_id}`;
            const initials = (item.course_title || 'ED')
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();

            return (
              <article
                key={item.enrollment_id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200/80 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-xs md:flex-row md:items-center"
              >
                {item.thumbnail_url ? (
                  <img
                    src={item.thumbnail_url}
                    alt={item.course_title}
                    className="h-24 w-full shrink-0 rounded-lg border border-slate-100 object-cover md:h-20 md:w-32"
                  />
                ) : (
                  <div className="flex h-24 w-full shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-semibold text-slate-200 md:h-20 md:w-32">
                    {initials}
                  </div>
                )}

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="text-sm font-semibold text-slate-900">{item.course_title}</h2>
                    {item.level && <Badge color="slate">{formatLevel(item.level)}</Badge>}
                    {stage.key === 'not_started' ? (
                      <Badge color="slate">Not Started</Badge>
                    ) : (
                      <StatusBadge status={stage.key} />
                    )}
                  </div>

                  <div className="flex max-w-lg items-center gap-2.5">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          stage.key === 'completed' ? 'bg-emerald-600' : 'bg-brand-600'
                        }`}
                        style={{ width: `${stage.pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-600 tabular-nums">
                      {stage.pct}%
                    </span>
                  </div>

                  <p className="truncate text-xs text-slate-500">
                    {item.last_lesson_title
                      ? `Last studied: ${item.last_lesson_title}`
                      : 'Ready to begin your first lesson'}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2 md:flex-col md:items-stretch">
                  <Link to={targetUrl} className="flex-1 md:flex-initial">
                    <Button size="sm" className="w-full">
                      {stage.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <Link to={`/courses/${item.course_id}`} className="flex-1 md:flex-initial">
                    <Button variant="secondary" size="sm" className="w-full">
                      Overview
                    </Button>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}