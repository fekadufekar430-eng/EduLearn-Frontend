import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  Users,
  Clock,
  Send,
  Archive,
  Loader2,
  BookOpen,
  Layers,
  ExternalLink,
  Image as ImageIcon,
  RefreshCw,
  X,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import { formatLevel, formatMinutes } from '../../utils/formatters';
import { Button, PageHeader, EmptyState } from '../../components/common/UI';
import { SkeletonLine } from '../../components/common/Skeleton';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import CourseThumbnailPicker from '../../components/course/CourseThumbnailPicker';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'published', label: 'Published' },
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'draft', label: 'Draft' },
  { id: 'archived', label: 'Archived' },
];

export default function InstructorCoursesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [statusFilter, setStatusFilter] = useState('all');

  const [archiveTarget, setArchiveTarget] = useState(null);
  const [thumbTarget, setThumbTarget] = useState(null);
  const [uploadingThumb, setUploadingThumb] = useState(false);

  const loadCourses = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const res = await api.get('/courses/mine', { params: { limit: 100 } });
        const items = Array.isArray(res.data?.data?.items) ? res.data.data.items : [];
        setCourses(items);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load courses.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const statusCounts = useMemo(() => {
    const counts = {
      all: courses.length,
      published: 0,
      pending_review: 0,
      draft: 0,
      archived: 0,
    };
    for (const c of courses) {
      if (Object.prototype.hasOwnProperty.call(counts, c.status)) {
        counts[c.status] += 1;
      }
    }
    return counts;
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesSearch =
        !q ||
        (course.title || '').toLowerCase().includes(q) ||
        (course.category_name || '').toLowerCase().includes(q) ||
        (course.instructor_name || '').toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || course.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [courses, debouncedSearch, statusFilter]);

  const hasActiveFilters = Boolean(search.trim() || statusFilter !== 'all');

  const handlePublish = async (course) => {
    setBusyId(course.course_id);
    try {
      const res = await api.post(`/courses/${course.course_id}/publish`);
      const nextStatus = res.data?.data?.status || 'published';
      setCourses((prev) =>
        prev.map((c) => (c.course_id === course.course_id ? { ...c, status: nextStatus } : c))
      );
      toast.success(
        nextStatus === 'pending_review'
          ? `"${course.title}" submitted for review.`
          : `"${course.title}" published.`
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Could not publish this course.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setBusyId(archiveTarget.course_id);
    try {
      await api.post(`/courses/${archiveTarget.course_id}/archive`);
      setCourses((prev) =>
        prev.map((c) =>
          c.course_id === archiveTarget.course_id ? { ...c, status: 'archived' } : c
        )
      );
      toast.success(`"${archiveTarget.title}" archived.`);
      setArchiveTarget(null);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not archive this course.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadThumbnail = async ({ file }) => {
    if (!thumbTarget || !file) return;
    setUploadingThumb(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(`/uploads/courses/${thumbTarget.course_id}/thumbnail`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const nextUrl = res.data?.data?.thumbnail_url || res.data?.data?.url;
      setCourses((prev) =>
        prev.map((c) =>
          c.course_id === thumbTarget.course_id && nextUrl
            ? { ...c, thumbnail_url: nextUrl }
            : c
        )
      );
      toast.success('Thumbnail updated.');
      setThumbTarget(null);
      if (!nextUrl) await loadCourses({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload thumbnail.'));
    } finally {
      setUploadingThumb(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAdmin ? 'All Platform Courses' : 'My Courses'}
        description={
          isAdmin
            ? 'Browse, edit curriculum, and manage publishing across all instructor courses.'
            : 'Create, organize, and manage the publishing lifecycle of your courses.'
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadCourses({ silent: true })}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>
            <Link to="/instructor/courses/new">
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" /> New Course
              </Button>
            </Link>
          </>
        }
      />

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const count = statusCounts[tab.id] || 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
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
            placeholder="Search courses or categories..."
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

      {/* Courses Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-slate-200/80 bg-white"
            >
              <SkeletonLine className="h-36 w-full rounded-none" />
              <div className="space-y-3 p-4">
                <SkeletonLine className="h-3 w-28" />
                <SkeletonLine className="h-4 w-3/4" />
                <SkeletonLine className="h-8 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={courses.length === 0 ? 'No courses yet' : 'No matching courses'}
          description={
            courses.length === 0
              ? 'Create your first course to start adding modules, lessons, and assessments.'
              : 'No courses match your current search or status filter.'
          }
          action={
            courses.length === 0 ? (
              <Link to="/instructor/courses/new">
                <Button size="sm">
                  <Plus className="h-3.5 w-3.5" /> New Course
                </Button>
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => {
            const isBusy = busyId === course.course_id;
            const initials = (course.title || 'ED')
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();

            return (
              <article
                key={course.course_id}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white transition-all hover:border-slate-300 hover:shadow-xs"
              >
                <div className="relative h-36 w-full border-b border-slate-100 bg-slate-50">
                  {course.thumbnail_url ? (
                    <img
                      src={course.thumbnail_url}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-900 text-lg font-semibold tracking-tight text-slate-200">
                      {initials}
                    </div>
                  )}

                  <div className="absolute left-3 top-3">
                    <StatusBadge status={course.status} className="bg-white/95 backdrop-blur-xs" />
                  </div>

                  <button
                    type="button"
                    onClick={() => setThumbTarget(course)}
                    title="Change thumbnail"
                    aria-label="Change thumbnail"
                    className="absolute right-3 top-3 rounded-lg border border-slate-200/80 bg-white/95 p-1.5 text-slate-600 opacity-90 transition hover:bg-white hover:text-slate-900 group-hover:opacity-100 cursor-pointer"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex-1">
                    <p className="text-[11px] font-medium text-slate-500">
                      {course.category_name || 'General'} · {formatLevel(course.level)}
                      {isAdmin && course.instructor_name ? ` · ${course.instructor_name}` : ''}
                    </p>
                    <h2 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900">
                      {course.title}
                    </h2>
                    {course.short_description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                        {course.short_description}
                      </p>
                    )}
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {Number(course.enrollment_count || 0).toLocaleString()} enrolled
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {formatMinutes(course.estimated_duration_minutes)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-3">
                    <Link
                      to={`/instructor/content?courseId=${course.course_id}`}
                      className="flex-1"
                    >
                      <Button variant="secondary" size="sm" className="w-full">
                        <Layers className="h-3.5 w-3.5" /> Manage Content
                      </Button>
                    </Link>

                    {course.status === 'draft' && (
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handlePublish(course)}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        Publish
                      </Button>
                    )}

                    {course.status === 'published' && (
                      <Link
                        to={`/courses/${course.course_id}`}
                        title="View public course page"
                        aria-label="View public course page"
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-brand-600"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}

                    {course.status !== 'archived' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setArchiveTarget(course)}
                        title="Archive course"
                        aria-label="Archive course"
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(thumbTarget)}
        onClose={() => !uploadingThumb && setThumbTarget(null)}
        title="Update Course Thumbnail"
        subtitle={thumbTarget?.title}
        size="sm"
      >
        {thumbTarget && (
          <CourseThumbnailPicker
            previewUrl={thumbTarget.thumbnail_url || ''}
            uploading={uploadingThumb}
            heightClass="h-48"
            onSelect={handleUploadThumbnail}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => !busyId && setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        title="Archive course?"
        message={
          archiveTarget
            ? `"${archiveTarget.title}" will be hidden from the public catalog. Existing learners will retain access to their records.`
            : ''
        }
        confirmLabel="Archive"
        variant="danger"
        loading={Boolean(busyId)}
      />
    </div>
  );
}