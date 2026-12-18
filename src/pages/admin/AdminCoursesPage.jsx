import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  BookOpen,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Layers,
  Loader2,
  Send,
  Archive,
  RefreshCw,
  Image as ImageIcon,
  Clock,
  X,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import {
  formatLevel,
  formatMinutes,
  formatInstructorName,
  formatUserName,
} from '../../utils/formatters';
import { Badge, Button, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { TableSkeleton } from '../../components/common/Skeleton';
import CourseThumbnailPicker from '../../components/course/CourseThumbnailPicker';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending_review', label: 'Pending Review' },
  { id: 'published', label: 'Published' },
  { id: 'draft', label: 'Draft' },
  { id: 'archived', label: 'Archived' },
];

function createInitialCourseForm(defaultInstructorId = '') {
  return {
    title: '',
    instructor_id: defaultInstructorId,
    category_id: '',
    level: 'beginner',
    estimated_duration_minutes: '',
    short_description: '',
    description: '',
    firstModule: '',
    firstLesson: '',
    publishNow: true,
    thumbnailFile: null,
    thumbnailName: '',
    thumbnailPreview: '',
  };
}

export default function AdminCoursesPage() {
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyCourseId, setBusyCourseId] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Create Course Modal
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [creatingCourse, setCreatingCourse] = useState(false);
  const [newCourse, setNewCourse] = useState(() => createInitialCourseForm(''));

  // Update Thumbnail Modal
  const [thumbCourse, setThumbCourse] = useState(null);
  const [uploadingThumb, setUploadingThumb] = useState(false);

  // Confirm Dialogs
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  const loadAll = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [mineRes, publicRes, pendingRes, catRes, instRes] = await Promise.all([
          api
            .get('/courses/mine', { params: { limit: 100 } })
            .catch(() => ({ data: { data: { items: [] } } })),
          api
            .get('/courses', { params: { limit: 100 } })
            .catch(() => ({ data: { data: { items: [] } } })),
          api
            .get('/admin/courses/pending-review', { params: { limit: 100 } })
            .catch(() => ({ data: { data: { items: [] } } })),
          api.get('/categories').catch(() => ({ data: { data: [] } })),
          api
            .get('/admin/users', { params: { role: 'instructor', status: 'active', limit: 100 } })
            .catch(() => ({ data: { data: { items: [] } } })),
        ]);

        const extractItems = (res) => {
          const raw = res.data?.data;
          return Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
        };

        const mergedMap = new Map();
        [...extractItems(publicRes), ...extractItems(mineRes), ...extractItems(pendingRes)].forEach(
          (c) => {
            const id = c.course_id ?? c.id;
            if (!id) return;
            const existing = mergedMap.get(id) || {};
            mergedMap.set(id, {
              ...existing,
              ...c,
              course_id: id,
              status: c.status || existing.status || 'published',
            });
          }
        );

        const mergedCourses = Array.from(mergedMap.values()).sort((a, b) => {
          // Surface pending_review courses first for quick moderation
          if (a.status === 'pending_review' && b.status !== 'pending_review') return -1;
          if (b.status === 'pending_review' && a.status !== 'pending_review') return 1;
          return new Date(b.created_at || 0) - new Date(a.created_at || 0);
        });

        const activeInstructors = extractItems(instRes);
        setCourses(mergedCourses);
        setCategories(extractItems(catRes));
        setInstructors(activeInstructors);

        if (activeInstructors.length > 0) {
          setNewCourse((prev) => ({
            ...prev,
            instructor_id: prev.instructor_id || String(activeInstructors[0].user_id),
          }));
        }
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
    loadAll();
  }, [loadAll]);

  const statusCounts = useMemo(() => {
    const counts = {
      all: courses.length,
      pending_review: 0,
      published: 0,
      draft: 0,
      archived: 0,
    };
    courses.forEach((c) => {
      if (Object.prototype.hasOwnProperty.call(counts, c.status)) {
        counts[c.status] += 1;
      }
    });
    return counts;
  }, [courses]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return courses.filter((c) => {
      const title = (c.title || '').toLowerCase();
      const inst = formatInstructorName(c).toLowerCase();
      const matchSearch = !q || title.includes(q) || inst.includes(q);
      const catName = c.category_name || 'Uncategorized';
      const matchCat = categoryFilter === 'all' || catName === categoryFilter;
      const matchStatus = statusFilter === 'all' || c.status === statusFilter;
      return matchSearch && matchCat && matchStatus;
    });
  }, [courses, debouncedSearch, categoryFilter, statusFilter]);

  const categoryOptions = useMemo(() => {
    const names = new Set(courses.map((c) => c.category_name || 'Uncategorized'));
    return ['all', ...Array.from(names)];
  }, [courses]);

  const hasActiveFilters = Boolean(
    search.trim() || categoryFilter !== 'all' || statusFilter !== 'all'
  );

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    const title = newCourse.title.trim();
    if (title.length < 3) {
      toast.error('Course title must be at least 3 characters.');
      return;
    }
    if (!newCourse.instructor_id) {
      toast.error('Assign an active instructor.');
      return;
    }

    setCreatingCourse(true);
    try {
      const duration = Number(newCourse.estimated_duration_minutes);
      const payload = {
        title,
        instructor_id: Number(newCourse.instructor_id),
        level: newCourse.level,
        short_description:
          newCourse.short_description.trim() ||
          newCourse.description.trim().slice(0, 200) ||
          null,
        description: newCourse.description.trim() || null,
      };
      if (newCourse.category_id) payload.category_id = Number(newCourse.category_id);
      if (Number.isFinite(duration) && duration >= 1) {
        payload.estimated_duration_minutes = Math.round(duration);
      }

      const courseRes = await api.post('/courses', payload);
      const createdId = courseRes.data?.data?.course_id;

      if (createdId && newCourse.thumbnailFile) {
        const fd = new FormData();
        fd.append('file', newCourse.thumbnailFile);
        await api.post(`/uploads/courses/${createdId}/thumbnail`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      const contentStatus = newCourse.publishNow ? 'published' : 'draft';
      if (createdId && newCourse.firstModule.trim()) {
        const modRes = await api.post('/modules', {
          course_id: createdId,
          title: newCourse.firstModule.trim(),
          position: 1,
          status: contentStatus,
        });
        const modId = modRes.data?.data?.module_id;

        if (modId && newCourse.firstLesson.trim()) {
          await api.post('/lessons', {
            module_id: modId,
            title: newCourse.firstLesson.trim(),
            content_type: 'text',
            estimated_minutes: 15,
            position: 1,
            is_preview: true,
            status: contentStatus,
          });
        }
      }

      // Admin-created courses publish directly to the public catalog (bypassing review queue)
      if (createdId && newCourse.publishNow) {
        await api.post(`/courses/${createdId}/publish`);
      }

      toast.success(
        newCourse.publishNow
          ? `"${title}" published to the public catalog.`
          : `"${title}" saved as draft.`
      );
      setNewCourse(createInitialCourseForm(instructors[0] ? String(instructors[0].user_id) : ''));
      setShowAddCourse(false);
      await loadAll({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create course.'));
    } finally {
      setCreatingCourse(false);
    }
  };

  const handleApproveCourse = async (course) => {
    setBusyCourseId(course.course_id);
    try {
      await api.patch(`/admin/courses/${course.course_id}/review`, { decision: 'approve' });
      toast.success(`"${course.title}" approved and published to the public catalog.`);
      await loadAll({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to approve course.'));
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setBusyCourseId(rejectTarget.course_id);
    try {
      await api.patch(`/admin/courses/${rejectTarget.course_id}/review`, { decision: 'reject' });
      toast.success(`"${rejectTarget.title}" returned to draft for instructor revision.`);
      setRejectTarget(null);
      await loadAll({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to return course to draft.'));
    } finally {
      setBusyCourseId(null);
    }
  };

  const handlePublishCourse = async (course) => {
    setBusyCourseId(course.course_id);
    try {
      await api.post(`/courses/${course.course_id}/publish`);
      toast.success(`"${course.title}" published to the public catalog.`);
      await loadAll({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to publish course.'));
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setBusyCourseId(archiveTarget.course_id);
    try {
      await api.post(`/courses/${archiveTarget.course_id}/archive`);
      toast.success(`"${archiveTarget.title}" archived.`);
      setArchiveTarget(null);
      await loadAll({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to archive course.'));
    } finally {
      setBusyCourseId(null);
    }
  };

  const handleUploadExistingThumbnail = async ({ file }) => {
    if (!file || !thumbCourse) return;

    setUploadingThumb(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      await api.post(`/uploads/courses/${thumbCourse.course_id}/thumbnail`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Thumbnail updated.');
      setThumbCourse(null);
      await loadAll({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload thumbnail.'));
    } finally {
      setUploadingThumb(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Courses"
        description="Review instructor submissions, publish approved courses, and manage the catalog."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadAll({ silent: true })}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>
            <Button size="sm" onClick={() => setShowAddCourse(true)}>
              <Plus className="h-3.5 w-3.5" /> New Course
            </Button>
          </>
        }
      />

      {/* Pending Review Queue Banner */}
      {!loading && statusCounts.pending_review > 0 && statusFilter !== 'pending_review' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong className="font-semibold">
                {statusCounts.pending_review} instructor course
                {statusCounts.pending_review === 1 ? '' : 's'}
              </strong>{' '}
              waiting for your review before appearing on the public catalog.
            </span>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setStatusFilter('pending_review')}>
            Review Queue ({statusCounts.pending_review})
          </Button>
        </div>
      )}

      {/* Unified Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 xl:flex-row xl:items-center xl:justify-between">
        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const count = statusCounts[tab.id] || 0;
            const isPendingAlert = tab.id === 'pending_review' && count > 0 && !active;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : isPendingAlert
                      ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100/80'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : isPendingAlert
                        ? 'bg-amber-200/80 text-amber-900'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Category + Search */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-600 focus:bg-white"
          >
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All categories' : cat}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses or instructors..."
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
      </div>

      {/* Courses Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            statusFilter === 'pending_review'
              ? 'No courses pending review'
              : 'No courses found'
          }
          description={
            statusFilter === 'pending_review'
              ? 'All instructor course submissions have been reviewed.'
              : 'Try adjusting your filters or create a new course.'
          }
          action={
            hasActiveFilters ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                  setStatusFilter('all');
                }}
              >
                Clear filters
              </Button>
            ) : (
              <Button size="sm" onClick={() => setShowAddCourse(true)}>
                <Plus className="h-3.5 w-3.5" /> New Course
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Course</th>
                  <th className="px-4 py-3">Instructor</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((course) => {
                  const isBusy = busyCourseId === course.course_id;
                  const isPending = course.status === 'pending_review';

                  return (
                    <tr
                      key={course.course_id}
                      className={`transition-colors hover:bg-slate-50/70 ${
                        isPending ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setThumbCourse(course)}
                            title="Update thumbnail"
                            className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 transition hover:border-brand-600 cursor-pointer"
                          >
                            {course.thumbnail_url ? (
                              <img
                                src={course.thumbnail_url}
                                alt={course.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="flex h-full w-full items-center justify-center text-slate-400">
                                <ImageIcon className="h-4 w-4" />
                              </span>
                            )}
                          </button>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{course.title}</p>
                            {course.estimated_duration_minutes && (
                              <p className="text-[11px] text-slate-400">
                                {formatMinutes(course.estimated_duration_minutes)}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {formatInstructorName(course)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {course.category_name || 'Uncategorized'}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge color="slate">{formatLevel(course.level)}</Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={course.status} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isPending && (
                            <>
                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleApproveCourse(course)}
                              >
                                {isBusy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                )}
                                Approve
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => setRejectTarget(course)}
                                className="text-red-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </Button>
                            </>
                          )}

                          {course.status === 'draft' && (
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handlePublishCourse(course)}
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              Publish
                            </Button>
                          )}

                          <Link to={`/instructor/content?courseId=${course.course_id}`}>
                            <Button variant="secondary" size="sm">
                              <Layers className="h-3.5 w-3.5" /> Content
                            </Button>
                          </Link>

                          {(course.status === 'published' || isPending) && (
                            <Link
                              to={`/courses/${course.course_id}`}
                              title={isPending ? 'Inspect course page before approving' : 'Open public page'}
                              aria-label="Open course page"
                              className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-slate-300 hover:text-brand-600"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          )}

                          {course.status !== 'archived' && !isPending && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setArchiveTarget(course)}
                              title="Archive course"
                              aria-label="Archive course"
                              className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Course Modal */}
      <Modal
        open={showAddCourse}
        onClose={() => !creatingCourse && setShowAddCourse(false)}
        title="New Course"
        subtitle="Admin-created courses can be published immediately to the public catalog"
        size="lg"
      >
        <form onSubmit={handleCreateCourse} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-12">
            <div className="space-y-3 sm:col-span-7">
              <div>
                <label className="block text-xs font-medium text-slate-700">Title *</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={newCourse.title}
                  onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
                  placeholder="e.g. Full-Stack Node.js & MySQL"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">Instructor *</label>
                <select
                  required
                  value={newCourse.instructor_id}
                  onChange={(e) => setNewCourse({ ...newCourse, instructor_id: e.target.value })}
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

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Category</label>
                  <select
                    value={newCourse.category_id}
                    onChange={(e) => setNewCourse({ ...newCourse, category_id: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                  >
                    <option value="">Uncategorized</option>
                    {categories.map((cat) => {
                      const catId = cat.category_id ?? cat.id;
                      return (
                        <option key={catId} value={String(catId)}>
                          {cat.name}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">Level</label>
                  <select
                    value={newCourse.level}
                    onChange={(e) => setNewCourse({ ...newCourse, level: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-1 sm:col-span-5">
              <label className="block text-xs font-medium text-slate-700">Thumbnail</label>
              <CourseThumbnailPicker
                previewUrl={newCourse.thumbnailPreview}
                fileName={newCourse.thumbnailName}
                heightClass="h-40"
                disabled={creatingCourse}
                onSelect={({ file, fileName, previewUrl }) =>
                  setNewCourse((prev) => ({
                    ...prev,
                    thumbnailFile: file,
                    thumbnailName: fileName,
                    thumbnailPreview: previewUrl,
                  }))
                }
                onClear={() =>
                  setNewCourse((prev) => ({
                    ...prev,
                    thumbnailFile: null,
                    thumbnailName: '',
                    thumbnailPreview: '',
                  }))
                }
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">Short Summary</label>
              <input
                type="text"
                maxLength={500}
                value={newCourse.short_description}
                onChange={(e) => setNewCourse({ ...newCourse, short_description: e.target.value })}
                placeholder="Concise summary for catalog cards"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Duration (min)</label>
              <input
                type="number"
                min={1}
                value={newCourse.estimated_duration_minutes}
                onChange={(e) =>
                  setNewCourse({ ...newCourse, estimated_duration_minutes: e.target.value })
                }
                placeholder="e.g. 120"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Description</label>
            <textarea
              rows={2}
              value={newCourse.description}
              onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
              placeholder="Detailed overview of course goals and topics..."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-brand-600"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                First Module <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={newCourse.firstModule}
                onChange={(e) => setNewCourse({ ...newCourse, firstModule: e.target.value })}
                placeholder="e.g. Module 1: Getting Started"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                First Preview Lesson <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={newCourse.firstLesson}
                onChange={(e) => setNewCourse({ ...newCourse, firstLesson: e.target.value })}
                placeholder="e.g. Course Overview"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={newCourse.publishNow}
              onChange={(e) => setNewCourse({ ...newCourse, publishNow: e.target.checked })}
              className="h-4 w-4 rounded accent-brand-600"
            />
            Publish immediately to the public catalog (administrators bypass review queue)
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={creatingCourse}
              onClick={() => setShowAddCourse(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={creatingCourse || instructors.length === 0}>
              {creatingCourse && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {newCourse.publishNow ? 'Create & Publish' : 'Save Draft'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Update Thumbnail Modal */}
      <Modal
        open={Boolean(thumbCourse)}
        onClose={() => !uploadingThumb && setThumbCourse(null)}
        title="Update Thumbnail"
        subtitle={thumbCourse?.title}
        size="sm"
      >
        {thumbCourse && (
          <CourseThumbnailPicker
            previewUrl={thumbCourse.thumbnail_url || ''}
            uploading={uploadingThumb}
            heightClass="h-48"
            onSelect={handleUploadExistingThumbnail}
          />
        )}
      </Modal>

      {/* Reject Confirmation (returns to draft for revision) */}
      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => !busyCourseId && setRejectTarget(null)}
        onConfirm={handleConfirmReject}
        title="Return course to draft?"
        message={
          rejectTarget
            ? `"${rejectTarget.title}" will not be published and will return to draft status so the instructor can revise and resubmit it.`
            : ''
        }
        confirmLabel="Return to Draft"
        variant="danger"
        loading={Boolean(busyCourseId)}
      />

      {/* Archive Confirmation */}
      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => !busyCourseId && setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        title="Archive course?"
        message={
          archiveTarget
            ? `"${archiveTarget.title}" will be removed from the public catalog.`
            : ''
        }
        confirmLabel="Archive"
        variant="danger"
        loading={Boolean(busyCourseId)}
      />
    </div>
  );
}