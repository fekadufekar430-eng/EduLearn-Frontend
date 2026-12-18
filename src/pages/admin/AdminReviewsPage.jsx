import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Star,
  Eye,
  EyeOff,
  Trash2,
  Loader2,
  RefreshCw,
  Search,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import { formatDate } from '../../utils/formatters';
import { Button, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'visible', label: 'Visible' },
  { key: 'hidden', label: 'Hidden' },
  { key: 'removed', label: 'Removed' },
];

export default function AdminReviewsPage() {
  const toast = useToast();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [ratingFilter, setRatingFilter] = useState('all');
  const [removeTarget, setRemoveTarget] = useState(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/reviews', { params: { limit: 100 } });
      const raw = res.data?.data;
      setReviews(Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load reviews.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleModerate = async (reviewId, nextStatus) => {
    setBusyId(reviewId);
    try {
      await api.patch(`/admin/reviews/${reviewId}`, { status: nextStatus });
      setReviews((prev) =>
        prev.map((r) => (r.review_id === reviewId ? { ...r, status: nextStatus } : r))
      );
      toast.success(`Review #${reviewId} marked as ${nextStatus}.`);
      setRemoveTarget(null);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update review status.'));
    } finally {
      setBusyId(null);
    }
  };

  const countByStatus = (key) =>
    key === 'all' ? reviews.length : reviews.filter((r) => r.status === key).length;

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return reviews.filter((rev) => {
      const matchTab = activeTab === 'all' || rev.status === activeTab;
      const matchRating = ratingFilter === 'all' || Number(rev.rating) === Number(ratingFilter);
      const matchSearch =
        !q ||
        (rev.course_title || '').toLowerCase().includes(q) ||
        (rev.title || '').toLowerCase().includes(q) ||
        (rev.comment || '').toLowerCase().includes(q) ||
        String(rev.student_id || '').includes(q);
      return matchTab && matchRating && matchSearch;
    });
  }, [reviews, activeTab, ratingFilter, debouncedSearch]);

  const averageVisibleRating = useMemo(() => {
    const visible = reviews.filter((r) => r.status === 'visible');
    if (visible.length === 0) return null;
    const sum = visible.reduce((acc, r) => acc + Number(r.rating || 0), 0);
    return (sum / visible.length).toFixed(1);
  }, [reviews]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Course Reviews"
        actions={
          <>
            {averageVisibleRating && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {averageVisibleRating} avg
              </span>
            )}
            <Button variant="secondary" size="sm" onClick={loadReviews}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200/80 bg-white p-1">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {tab.label}{' '}
              <span className="ml-1 opacity-70 tabular-nums">{countByStatus(tab.key)}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search course or comment..."
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs outline-none focus:border-brand-600"
            />
          </div>

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            aria-label="Filter by rating"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-600"
          >
            <option value="all">All ratings</option>
            <option value="5">5 stars</option>
            <option value="4">4 stars</option>
            <option value="3">3 stars</option>
            <option value="2">2 stars</option>
            <option value="1">1 star</option>
          </select>
        </div>
      </div>

      {/* Reviews Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-xs text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
          Loading reviews...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No reviews found"
          description="No course reviews match the selected filters."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">Review</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rev) => {
                  const isBusy = busyId === rev.review_id;
                  return (
                    <tr key={rev.review_id} className="transition-colors hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <Link
                          to={`/courses/${rev.course_id}`}
                          className="inline-flex items-center gap-1 font-medium text-slate-900 hover:text-brand-600"
                        >
                          <span>{rev.course_title || `Course #${rev.course_id}`}</span>
                          <ExternalLink className="h-3 w-3 text-slate-400" />
                        </Link>
                        <p className="text-[11px] text-slate-400">
                          Student #{rev.student_id} · #{rev.review_id}
                        </p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-0.5 text-amber-500">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star
                              key={n}
                              className={`h-3.5 w-3.5 ${
                                n <= Number(rev.rating || 0)
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                      <td className="max-w-sm py-3 px-4">
                        {rev.title && (
                          <p className="text-xs font-semibold text-slate-900">{rev.title}</p>
                        )}
                        <p className="line-clamp-2 text-xs text-slate-600">
                          {rev.comment || '—'}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={rev.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDate(rev.created_at)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {rev.status !== 'visible' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleModerate(rev.review_id, 'visible')}
                            >
                              <Eye className="h-3.5 w-3.5" /> Show
                            </Button>
                          )}
                          {rev.status !== 'hidden' && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleModerate(rev.review_id, 'hidden')}
                            >
                              <EyeOff className="h-3.5 w-3.5" /> Hide
                            </Button>
                          )}
                          {rev.status !== 'removed' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setRemoveTarget(rev)}
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              aria-label="Remove review"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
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

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => !busyId && setRemoveTarget(null)}
        onConfirm={() => removeTarget && handleModerate(removeTarget.review_id, 'removed')}
        title="Remove review?"
        message="This review will be hidden from all public course pages and marked as removed."
        confirmLabel="Remove"
        loading={Boolean(busyId)}
      />
    </div>
  );
}