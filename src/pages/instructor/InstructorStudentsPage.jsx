import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Users,
  CheckCircle2,
  Loader2,
  AlertCircle,
  RefreshCw,
  Clock,
  Circle,
  Download,
  X,
  Plus,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import { formatRelativeShort } from '../../utils/formatters';
import { Button, Badge, PageHeader, EmptyState } from '../../components/common/UI';
import { SkeletonLine } from '../../components/common/Skeleton';
import Modal from '../../components/common/Modal';

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'not_started', label: 'Not Started' },
];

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

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getLearnerBucket(enr) {
  if (enr.status === 'completed') return 'completed';
  if (Number(enr.progress_percent || 0) > 0) return 'in_progress';
  return 'not_started';
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export default function InstructorStudentsPage() {
  const toast = useToast();

  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [courseFilter, setCourseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Enrollment Details Modal
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadStudents = useCallback(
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

        const merged = batches
          .flat()
          .sort(
            (a, b) =>
              new Date(b.last_accessed_at || b.enrolled_at || 0) -
              new Date(a.last_accessed_at || a.enrolled_at || 0)
          );
        setEnrollments(merged);
      } catch (err) {
        const msg = extractApiError(err, 'Failed to load enrolled students.');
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
    loadStudents();
  }, [loadStudents]);

  const handleInspectStudent = async (enr) => {
    setSelectedEnrollment({ ...enr, lessons: [] });
    setDetailLoading(true);
    try {
      const res = await api.get(`/learning/enrollments/${enr.enrollment_id}`);
      const detail = res.data?.data;
      if (detail) {
        setSelectedEnrollment((prev) => ({
          ...(prev || enr),
          ...detail,
          lessons: Array.isArray(detail.lessons) ? detail.lessons : [],
        }));
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load lesson progress details.'));
    } finally {
      setDetailLoading(false);
    }
  };

  // Scope counts by selected course so tabs accurately reflect the course selection
  const courseScoped = useMemo(() => {
    if (courseFilter === 'all') return enrollments;
    return enrollments.filter((enr) => String(enr.course_id) === String(courseFilter));
  }, [enrollments, courseFilter]);

  const statusCounts = useMemo(() => {
    const counts = { all: courseScoped.length, in_progress: 0, completed: 0, not_started: 0 };
    for (const enr of courseScoped) {
      counts[getLearnerBucket(enr)] += 1;
    }
    return counts;
  }, [courseScoped]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return courseScoped.filter((enr) => {
      const name = formatStudentName(enr).toLowerCase();
      const email = (enr.email || '').toLowerCase();
      const matchSearch = !q || name.includes(q) || email.includes(q);
      const matchStatus = statusFilter === 'all' || getLearnerBucket(enr) === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [courseScoped, debouncedSearch, statusFilter]);

  const hasActiveFilters = Boolean(
    search.trim() || courseFilter !== 'all' || statusFilter !== 'all'
  );

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const headers = ['Student Name', 'Email', 'Course', 'Progress (%)', 'Status', 'Enrolled', 'Last Active'];
    const rows = filtered.map((s) => [
      formatStudentName(s),
      s.email || '',
      s.course_title || '',
      Math.round(Number(s.progress_percent || 0)),
      s.status || '',
      formatDate(s.enrolled_at),
      formatDate(s.last_accessed_at || s.enrolled_at),
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `enrolled-students-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} student record${filtered.length === 1 ? '' : 's'}.`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enrolled Students"
        description="Monitor learner enrollments, lesson-by-lesson completion, and recent activity."
        actions={
          <>
            {filtered.length > 0 && (
              <Button variant="secondary" size="sm" onClick={handleExportCsv}>
                <Download className="h-3.5 w-3.5" /> Export CSV
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadStudents({ silent: true })}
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

      {/* Unified Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 xl:flex-row xl:items-center xl:justify-between">
        {/* Status Filter Pills */}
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

        {/* Course Selector + Search */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            aria-label="Filter by course"
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none transition focus:border-brand-600 focus:bg-white"
          >
            <option value="all">All Courses ({courses.length})</option>
            {courses.map((c) => (
              <option key={c.course_id} value={String(c.course_id)}>
                {c.title}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or email..."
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

      {/* Students Roster */}
      {loading ? (
        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5">
          <SkeletonLine className="h-4 w-48" />
          <SkeletonLine className="h-12 w-full" />
          <SkeletonLine className="h-12 w-full" />
          <SkeletonLine className="h-12 w-full" />
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No courses yet"
          description="Create and publish a course first to start receiving student enrollments."
          action={
            <Link to="/instructor/courses/new">
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" /> New Course
              </Button>
            </Link>
          }
        />
      ) : enrollments.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No students enrolled yet"
          description="Once learners enroll in your published courses, their names, progress, and lesson activity will appear here."
          action={
            <Link to="/instructor/courses">
              <Button variant="secondary" size="sm">
                Manage Courses
              </Button>
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching students"
          description="No enrollments match your current search or filter criteria."
          action={
            hasActiveFilters && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setCourseFilter('all');
                  setStatusFilter('all');
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last Active</th>
                  <th className="px-5 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((student) => {
                  const name = formatStudentName(student);
                  const progress = Math.round(Number(student.progress_percent || 0));
                  const bucket = getLearnerBucket(student);

                  return (
                    <tr
                      key={student.enrollment_id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                              bucket === 'completed'
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                : 'bg-blue-50 text-brand-600 ring-1 ring-blue-200'
                            }`}
                          >
                            {getInitials(name)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{name}</p>
                            <p className="truncate text-[11px] text-slate-500">{student.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        {student.course_title}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full ${
                                progress >= 100 ? 'bg-emerald-500' : 'bg-brand-600'
                              }`}
                              style={{ width: `${Math.min(100, progress)}%` }}
                            />
                          </div>
                          <span className="font-semibold text-slate-700 tabular-nums">
                            {progress}%
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <Badge
                          color={
                            bucket === 'completed'
                              ? 'green'
                              : bucket === 'in_progress'
                                ? 'blue'
                                : 'slate'
                          }
                        >
                          {bucket === 'completed'
                            ? 'Completed'
                            : bucket === 'in_progress'
                              ? 'In Progress'
                              : 'Not Started'}
                        </Badge>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-500 tabular-nums">
                        {formatRelativeShort(student.last_accessed_at || student.enrolled_at)}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleInspectStudent(student)}
                        >
                          View Progress
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Student Lesson Progress Detail Modal */}
      <Modal
        open={Boolean(selectedEnrollment)}
        onClose={() => setSelectedEnrollment(null)}
        title="Learner Progress"
        subtitle={selectedEnrollment?.course_title}
        size="md"
      >
        {selectedEnrollment && (
          <div className="space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-brand-600 ring-1 ring-blue-200">
                {getInitials(formatStudentName(selectedEnrollment))}
              </div>
              <div className="min-w-0">
                <h4 className="truncate text-sm font-semibold text-slate-900">
                  {formatStudentName(selectedEnrollment)}
                </h4>
                <p className="truncate text-xs text-slate-500">{selectedEnrollment.email}</p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs">
              <div>
                <dt className="text-slate-500">Course Progress</dt>
                <dd className="mt-0.5 text-base font-semibold text-slate-900 tabular-nums">
                  {Math.round(Number(selectedEnrollment.progress_percent || 0))}%
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Status</dt>
                <dd className="mt-1 capitalize">
                  <Badge color={selectedEnrollment.status === 'completed' ? 'green' : 'blue'}>
                    {selectedEnrollment.status}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Enrolled</dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {formatDate(selectedEnrollment.enrolled_at)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Last Active</dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {formatDate(
                    selectedEnrollment.last_accessed_at || selectedEnrollment.enrolled_at
                  )}
                </dd>
              </div>
            </dl>

            <div>
              <h5 className="text-xs font-semibold text-slate-700">Lesson Breakdown</h5>
              {detailLoading ? (
                <div className="flex items-center justify-center py-6 text-xs text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
                  <span>Loading lessons...</span>
                </div>
              ) : (selectedEnrollment.lessons || []).length === 0 ? (
                <p className="mt-2 rounded-lg border border-dashed border-slate-200 py-5 text-center text-xs text-slate-500">
                  No published lessons recorded for this course yet.
                </p>
              ) : (
                <ul className="mt-2 max-h-60 space-y-1.5 overflow-y-auto pr-1">
                  {selectedEnrollment.lessons.map((lesson) => {
                    const done = lesson.progress_status === 'completed';
                    const active = lesson.progress_status === 'in_progress';
                    return (
                      <li
                        key={lesson.lesson_id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/70 bg-slate-50/50 px-3 py-2 text-xs"
                      >
                        <span className="flex min-w-0 items-center gap-2 font-medium text-slate-800">
                          {done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          ) : active ? (
                            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                          )}
                          <span className="truncate">{lesson.title}</span>
                        </span>
                        <Badge color={done ? 'green' : active ? 'yellow' : 'slate'}>
                          {done ? 'Completed' : active ? 'In Progress' : 'Not Started'}
                        </Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-100 pt-3">
              <Button variant="secondary" size="sm" onClick={() => setSelectedEnrollment(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}