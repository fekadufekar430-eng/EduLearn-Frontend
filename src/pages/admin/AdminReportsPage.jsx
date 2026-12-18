import { useCallback, useEffect, useMemo, useState } from 'react';
import { Flag, CheckCircle2, RefreshCw, Ban, Loader2, Search } from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import { formatDateTime, formatEntityLabel } from '../../utils/formatters';
import { Button, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';

function getReportTarget(report) {
  const type = report.target_type || report.entity_type || report.content_type || 'Content';
  const id = report.target_id || report.entity_id || report.content_id;
  return formatEntityLabel(type, id);
}

export default function AdminReportsPage() {
  const toast = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);

  const [selectedReport, setSelectedReport] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await api.get('/admin/reports', { params });
      const raw = res.data?.data;
      setReports(Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load reports.'));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const filteredReports = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return reports;
    return reports.filter((rep) => {
      const target = getReportTarget(rep).toLowerCase();
      const reason = (rep.reason || rep.description || '').toLowerCase();
      const reporter = (rep.reporter_email || '').toLowerCase();
      return (
        target.includes(q) ||
        reason.includes(q) ||
        reporter.includes(q) ||
        String(rep.report_id || '').includes(q)
      );
    });
  }, [reports, debouncedSearch]);

  const openReport = (report) => {
    setSelectedReport(report);
    setResolutionNotes(report.resolution_notes || '');
  };

  const handleUpdateStatus = async (nextStatus) => {
    if (!selectedReport) return;

    setSaving(true);
    try {
      const res = await api.patch(`/admin/reports/${selectedReport.report_id}`, {
        status: nextStatus,
        resolution_notes: resolutionNotes.trim(),
      });
      const updated = res.data?.data || {
        ...selectedReport,
        status: nextStatus,
        resolution_notes: resolutionNotes.trim(),
      };
      setSelectedReport((prev) => (prev ? { ...prev, ...updated } : null));
      toast.success(`Report #${selectedReport.report_id} marked as ${nextStatus.replace('_', ' ')}.`);
      await loadReports();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update report status.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Content Reports"
        actions={
          <Button variant="secondary" size="sm" onClick={loadReports}>
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
        }
      />

      {/* Search & Status Filter */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by target, reason, reporter, or ID..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter reports by status"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-600"
        >
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="under_review">Under Review</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-xs text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
          Loading reports...
        </div>
      ) : filteredReports.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No reports found"
          description="No flagged content matches the selected filters."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4">Reporter</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReports.map((rep) => (
                  <tr key={rep.report_id} className="transition-colors hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">
                      #{rep.report_id}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {getReportTarget(rep)}
                    </td>
                    <td className="max-w-xs truncate py-3 px-4 text-xs text-slate-600">
                      {rep.reason || rep.description || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {rep.reporter_email ||
                        (rep.reporter_id ? `User #${rep.reporter_id}` : 'Anonymous')}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateTime(rep.created_at)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={rep.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button variant="secondary" size="sm" onClick={() => openReport(rep)}>
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inspect & Resolve Modal */}
      <Modal
        open={Boolean(selectedReport)}
        onClose={() => !saving && setSelectedReport(null)}
        title={selectedReport ? `Report #${selectedReport.report_id}` : ''}
        subtitle={selectedReport ? getReportTarget(selectedReport) : ''}
        footer={
          selectedReport && (
            <>
              {selectedReport.status !== 'under_review' && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleUpdateStatus('under_review')}
                >
                  Under Review
                </Button>
              )}
              {selectedReport.status !== 'dismissed' && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleUpdateStatus('dismissed')}
                >
                  <Ban className="h-3.5 w-3.5" /> Dismiss
                </Button>
              )}
              {selectedReport.status !== 'resolved' && (
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={() => handleUpdateStatus('resolved')}
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Resolve
                </Button>
              )}
            </>
          )
        }
      >
        {selectedReport && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs">
              <div>
                <dt className="text-slate-500">Reporter</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {selectedReport.reporter_email ||
                    (selectedReport.reporter_id
                      ? `User #${selectedReport.reporter_id}`
                      : 'Anonymous')}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Status</dt>
                <dd className="mt-1">
                  <StatusBadge status={selectedReport.status} />
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Submitted</dt>
                <dd className="mt-0.5 text-slate-700 tabular-nums">
                  {formatDateTime(selectedReport.created_at)}
                </dd>
              </div>
              {selectedReport.resolved_at && (
                <div>
                  <dt className="text-slate-500">Resolved</dt>
                  <dd className="mt-0.5 text-slate-700 tabular-nums">
                    {formatDateTime(selectedReport.resolved_at)}
                  </dd>
                </div>
              )}
            </dl>

            <div className="space-y-1 text-xs">
              <p className="font-medium text-slate-500">Reason</p>
              <p className="text-sm font-medium text-slate-900">
                {selectedReport.reason || 'No reason provided'}
              </p>
              {selectedReport.details && <p className="text-slate-600">{selectedReport.details}</p>}
              {selectedReport.description &&
                selectedReport.description !== selectedReport.details && (
                  <p className="text-slate-600">{selectedReport.description}</p>
                )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Resolution Notes</label>
              <textarea
                rows={3}
                maxLength={10000}
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Document action taken or resolution details..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-brand-600"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}