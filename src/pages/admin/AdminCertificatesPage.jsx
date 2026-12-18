import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Search,
  RefreshCw,
  Loader2,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Ban,
  ShieldCheck,
  Download,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import { formatDate } from '../../utils/formatters';
import { Button, StatCard, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { TableSkeleton } from '../../components/common/Skeleton';

export default function AdminCertificatesPage() {
  const toast = useToast();

  const [certificates, setCertificates] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'valid' | 'revoked'

  // Revoke Modal
  const [revokingCert, setRevokingCert] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [submittingRevoke, setSubmittingRevoke] = useState(false);

  // Audit PDF Download
  const [downloadingId, setDownloadingId] = useState(null);

  const loadCertificates = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 100 };
      if (debouncedSearch.trim()) params.q = debouncedSearch.trim();
      if (statusFilter !== 'all') params.status = statusFilter;

      const res = await api.get('/certificates', { params });
      const payload = res.data?.data || {};
      const items = Array.isArray(payload.items) ? payload.items : [];
      setCertificates(items);
      setTotal(Number(payload.pagination?.total ?? items.length));
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load certificates.'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, toast]);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  const handleDownloadPdf = async (cert) => {
    setDownloadingId(cert.certificate_id);
    try {
      const res = await api.get(`/certificates/${cert.certificate_id}/download`);
      const url = res.data?.data?.download_url;
      if (url) {
        window.open(url, '_blank', 'noopener,noreferrer');
      } else {
        toast.error('PDF file is not available for this certificate.');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Could not download certificate PDF.'));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleConfirmRevoke = async (e) => {
    e.preventDefault();
    if (!revokingCert) return;

    setSubmittingRevoke(true);
    try {
      await api.post(`/certificates/${revokingCert.certificate_id}/revoke`, {
        reason: revokeReason.trim() || 'Revoked by administrator.',
      });
      toast.success(`Certificate #${revokingCert.certificate_id} revoked.`);
      setRevokingCert(null);
      setRevokeReason('');
      await loadCertificates();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to revoke certificate.'));
    } finally {
      setSubmittingRevoke(false);
    }
  };

  const validCount = certificates.filter((c) => !c.revoked_at).length;
  const revokedCount = certificates.filter((c) => Boolean(c.revoked_at)).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Certificates"
        actions={
          <>
            <Link to="/verify">
              <Button variant="secondary" size="sm">
                <ShieldCheck className="h-3.5 w-3.5" /> Public Verifier
              </Button>
            </Link>
            <Button variant="secondary" size="sm" onClick={loadCertificates}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </>
        }
      />

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Award} value={total.toLocaleString()} label="Total Issued" />
        <StatCard icon={CheckCircle2} value={validCount.toLocaleString()} label="Valid (Shown)" />
        <StatCard icon={XCircle} value={revokedCount.toLocaleString()} label="Revoked (Shown)" />
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by learner, email, course, or verification code..."
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-600"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter certificates by status"
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-brand-600"
        >
          <option value="all">All statuses</option>
          <option value="valid">Valid only</option>
          <option value="revoked">Revoked only</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : certificates.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates found"
          description="No issued certificates match your search or status filter."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3 px-4">Learner</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.map((cert) => {
                  const isRevoked = Boolean(cert.revoked_at);
                  const isDownloading = downloadingId === cert.certificate_id;

                  return (
                    <tr
                      key={cert.certificate_id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{cert.learner_name}</p>
                        <p className="text-[11px] text-slate-400">
                          {cert.learner_email} · #{cert.certificate_id}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs font-medium text-slate-800">
                        {cert.course_title}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">
                        {cert.verification_code.slice(0, 14)}…
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDate(cert.issued_at)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={isRevoked ? 'revoked' : 'valid'} />
                        {isRevoked && cert.revoked_reason && (
                          <p className="mt-1 max-w-44 truncate text-[11px] text-red-600">
                            {cert.revoked_reason}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/verify/${encodeURIComponent(cert.verification_code)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                          >
                            Verify <ExternalLink className="h-3 w-3 text-slate-400" />
                          </Link>

                          {!isRevoked && (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={isDownloading}
                                onClick={() => handleDownloadPdf(cert)}
                                title="Download PDF"
                              >
                                {isDownloading ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" />
                                )}
                              </Button>

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setRevokingCert(cert);
                                  setRevokeReason('');
                                }}
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              >
                                <Ban className="h-3.5 w-3.5" /> Revoke
                              </Button>
                            </>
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

      {/* Revoke Certificate Modal */}
      <Modal
        open={Boolean(revokingCert)}
        onClose={() => !submittingRevoke && setRevokingCert(null)}
        title={revokingCert ? `Revoke Certificate #${revokingCert.certificate_id}` : ''}
        subtitle={revokingCert ? `${revokingCert.learner_name} · ${revokingCert.course_title}` : ''}
        size="sm"
      >
        {revokingCert && (
          <form onSubmit={handleConfirmRevoke} className="space-y-4">
            <div>
              <label htmlFor="revoke-reason" className="block text-xs font-medium text-slate-700">
                Revocation reason *
              </label>
              <textarea
                id="revoke-reason"
                rows={3}
                required
                maxLength={500}
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="State why this certificate is being revoked..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none focus:border-brand-600"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={submittingRevoke}
                onClick={() => setRevokingCert(null)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="danger" size="sm" disabled={submittingRevoke}>
                {submittingRevoke && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm Revoke
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}