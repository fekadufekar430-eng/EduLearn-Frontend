import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Download,
  ExternalLink,
  ShieldCheck,
  Loader2,
  Printer,
  GraduationCap,
  RefreshCw,
  Copy,
  Check,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { Button, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { SkeletonLine } from '../../components/common/Skeleton';

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);
}

function getQrImageUrl(code) {
  const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(code)}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(verifyUrl)}`;
}

function printCertificatePdf(cert, learnerName) {
  const qrUrl = getQrImageUrl(cert.verification_code);
  const issueDate = escapeHtml(formatDate(cert.issued_at, 'N/A'));
  const safeLearner = escapeHtml(learnerName);
  const safeCourse = escapeHtml(cert.course_title || 'Course Certificate');
  const safeCode = escapeHtml(cert.verification_code || '');

  const printWin = window.open('', '_blank', 'width=1060,height=760');
  if (!printWin) return;

  printWin.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>EduLearn Certificate - ${safeLearner}</title>
  <style>
    @page { size: landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      font-family: Inter, system-ui, -apple-system, sans-serif;
      margin: 0;
      background: #f8fafc;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
    }
    .sheet {
      width: 960px;
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      border: 8px solid #0f172a;
    }
    .top-bar { height: 6px; background: #2563eb; }
    .inner {
      margin: 20px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      padding: 36px 48px;
      text-align: center;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      color: #0f172a;
      font-weight: 700;
      font-size: 16px;
      letter-spacing: 2px;
      text-transform: uppercase;
    }
    .brand-dot {
      width: 10px;
      height: 10px;
      border-radius: 2px;
      background: #2563eb;
      display: inline-block;
    }
    .subtitle {
      margin-top: 8px;
      font-size: 11px;
      letter-spacing: 3px;
      text-transform: uppercase;
      color: #2563eb;
      font-weight: 600;
    }
    h1 { margin: 14px 0 8px; font-size: 36px; color: #0f172a; }
    .lead { color: #64748b; font-size: 14px; margin: 6px 0; }
    .learner {
      display: inline-block;
      margin: 18px 0 12px;
      padding: 0 36px 8px;
      font-size: 32px;
      font-weight: 700;
      color: #1d4ed8;
      border-bottom: 2px solid #cbd5e1;
    }
    .course { font-size: 22px; font-weight: 600; color: #0f172a; margin: 10px 0 0; }
    .footer {
      margin-top: 38px;
      padding-top: 22px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      text-align: left;
    }
    .meta { font-size: 12px; color: #475569; line-height: 1.9; }
    .meta strong { color: #0f172a; }
    .code {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: #1d4ed8;
      font-size: 11px;
    }
    .qr-box { text-align: center; font-size: 10px; color: #64748b; }
    .qr-box img {
      width: 88px;
      height: 88px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 4px;
      background: #fff;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top-bar"></div>
    <div class="inner">
      <div class="brand"><span class="brand-dot"></span> EDULEARN PLATFORM</div>
      <div class="subtitle">Official Verified Credential</div>
      <h1>Certificate of Completion</h1>
      <p class="lead">This is to certify that</p>
      <div class="learner">${safeLearner}</div>
      <p class="lead">has successfully completed all lessons, exercises, and assessments for</p>
      <div class="course">${safeCourse}</div>
      <div class="footer">
        <div class="meta">
          <div><strong>Issued Date:</strong> ${issueDate}</div>
          <div><strong>Status:</strong> Verified &amp; Active</div>
          <div><strong>Certificate ID:</strong> <span class="code">${safeCode}</span></div>
        </div>
        <div class="qr-box">
          <img src="${qrUrl}" alt="Verification QR" />
          <div>Scan to Verify</div>
        </div>
      </div>
    </div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 450); };</script>
</body>
</html>`);
  printWin.document.close();
}

export default function StudentCertificatesPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';
  const toast = useToast();
  const navigate = useNavigate();

  const [certificates, setCertificates] = useState([]);
  const [completedEnrollments, setCompletedEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [issuingId, setIssuingId] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const [previewCert, setPreviewCert] = useState(null);
  const [verifyCode, setVerifyCode] = useState('');

  const loadData = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const [certRes, enrollRes] = await Promise.all([
          api.get('/certificates/me'),
          api.get('/learning/enrollments/me'),
        ]);

        const certList = Array.isArray(certRes.data?.data) ? certRes.data.data : [];
        const enrollList = Array.isArray(enrollRes.data?.data) ? enrollRes.data.data : [];

        setCertificates(certList);
        setCompletedEnrollments(
          enrollList.filter(
            (e) => e.status === 'completed' || Number(e.progress_percent || 0) >= 100
          )
        );
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load certificates.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const claimableEnrollments = completedEnrollments.filter(
    (enr) => !certificates.some((cert) => Number(cert.enrollment_id) === Number(enr.enrollment_id))
  );

  const handleIssueCertificate = async (enrollmentId) => {
    setIssuingId(enrollmentId);
    try {
      await api.post(`/certificates/enrollments/${enrollmentId}/issue`);
      toast.success('Certificate issued.');
      await loadData({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Could not issue certificate for this course yet.'));
    } finally {
      setIssuingId(null);
    }
  };

  const handleDownloadPdf = async (cert) => {
    setDownloadingId(cert.certificate_id);
    try {
      const res = await api.get(`/certificates/${cert.certificate_id}/download`);
      const downloadUrl = res.data?.data?.download_url;
      if (downloadUrl) {
        window.open(downloadUrl, '_blank', 'noopener,noreferrer');
      } else {
        setPreviewCert(cert);
      }
    } catch {
      setPreviewCert(cert);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCopyCode = async (code) => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success('Verification ID copied.');
      setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 2000);
    } catch {
      toast.error('Could not copy verification ID.');
    }
  };

  const handleVerifySubmit = (e) => {
    e.preventDefault();
    const cleaned = verifyCode.trim();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  const activeCerts = certificates.filter((c) => !c.revoked_at);
  const latestCert = activeCerts[0] || certificates[0] || null;
  const learnerName = user?.name || 'EduLearn Student';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certificates"
        description={
          isAdmin
            ? 'Credentials issued to your account in Student Preview, plus quick verification lookup.'
            : 'Claim, download, and share verifiable certificates for your completed courses.'
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            disabled={refreshing}
            onClick={() => loadData({ silent: true })}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </Button>
        }
      />

      {loading ? (
        <div className="space-y-3">
          <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-5">
            <SkeletonLine className="h-4 w-48" />
            <SkeletonLine className="h-3 w-72" />
          </div>
          <div className="space-y-2 rounded-xl border border-slate-200/80 bg-white p-5">
            <SkeletonLine className="h-4 w-40" />
            <SkeletonLine className="h-3 w-64" />
          </div>
        </div>
      ) : (
        <>
          {/* Ready to Claim */}
          {claimableEnrollments.length > 0 && (
            <section className="space-y-2.5 rounded-xl border border-blue-200/80 bg-blue-50/60 p-4">
              <p className="text-xs font-semibold text-slate-900">
                Ready to Claim ({claimableEnrollments.length})
              </p>
              <div className="space-y-2">
                {claimableEnrollments.map((enr) => (
                  <div
                    key={enr.enrollment_id}
                    className="flex flex-col justify-between gap-3 rounded-lg border border-blue-100 bg-white px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">{enr.course_title}</h2>
                      <p className="text-xs text-slate-500">
                        Completed ({Math.round(Number(enr.progress_percent || 100))}%)
                      </p>
                    </div>
                    <Button
                      size="sm"
                      disabled={issuingId === enr.enrollment_id}
                      onClick={() => handleIssueCertificate(enr.enrollment_id)}
                      className="shrink-0"
                    >
                      {issuingId === enr.enrollment_id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Award className="h-3.5 w-3.5" />
                      )}
                      Claim Certificate
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Earned Certificates */}
          {certificates.length === 0 ? (
            <EmptyState
              icon={Award}
              title="No certificates issued yet"
              description={
                claimableEnrollments.length > 0
                  ? 'Claim your certificate for a completed course above.'
                  : 'Complete a course and pass its final assessment to earn a verifiable certificate.'
              }
              action={
                claimableEnrollments.length === 0 && (
                  <Link to="/student/courses">
                    <Button size="sm">View My Courses</Button>
                  </Link>
                )
              }
            />
          ) : (
            <div className="space-y-3">
              {certificates.map((cert) => {
                const isRevoked = Boolean(cert.revoked_at);
                const isCopied = copiedCode === cert.verification_code;

                return (
                  <article
                    key={cert.certificate_id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/80 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-xs sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-3.5">
                      <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700">
                        <Award className="h-5 w-5 text-brand-600" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-semibold text-slate-900">
                            {cert.course_title}
                          </h2>
                          <StatusBadge status={isRevoked ? 'revoked' : 'valid'} />
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                          Issued {formatDate(cert.issued_at)}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <code className="max-w-full break-all rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                            {cert.verification_code}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(cert.verification_code)}
                            title="Copy verification ID"
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-slate-900 cursor-pointer"
                          >
                            {isCopied ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-600" />
                                <span className="text-emerald-700">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3 text-slate-400" />
                                <span>Copy ID</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {!isRevoked && (
                        <>
                          <Button
                            size="sm"
                            disabled={downloadingId === cert.certificate_id}
                            onClick={() => handleDownloadPdf(cert)}
                          >
                            {downloadingId === cert.certificate_id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            Download PDF
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setPreviewCert(cert)}
                          >
                            Preview
                          </Button>
                        </>
                      )}
                      <Link to={`/verify/${encodeURIComponent(cert.verification_code)}`}>
                        <Button variant="secondary" size="sm">
                          Verify <ExternalLink className="h-3 w-3" />
                        </Button>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Verification Lookup */}
          <section className="rounded-xl border border-slate-200/80 bg-white p-5">
            <div className="grid gap-5 md:grid-cols-12 md:items-center">
              <div className={latestCert ? 'md:col-span-9' : 'md:col-span-12'}>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-brand-600" />
                  <h3 className="text-sm font-semibold text-slate-900">Verify a Certificate</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Enter any 32–64 character verification ID to confirm credential authenticity.
                </p>
                <form onSubmit={handleVerifySubmit} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="Paste verification code..."
                    className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 font-mono text-xs outline-none transition focus:border-brand-600 focus:bg-white"
                  />
                  <Button type="submit" size="sm" disabled={!verifyCode.trim()}>
                    Verify
                  </Button>
                </form>
              </div>

              {latestCert && (
                <div className="flex flex-col items-center md:col-span-3 md:border-l md:border-slate-100 md:pl-5">
                  <img
                    src={getQrImageUrl(latestCert.verification_code)}
                    alt="Latest certificate QR code"
                    className="h-24 w-24 rounded-lg border border-slate-200 bg-white p-1"
                  />
                  <span className="mt-1.5 text-[11px] text-slate-500">Latest credential QR</span>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* Official Certificate Preview Modal */}
      <Modal
        open={Boolean(previewCert)}
        onClose={() => setPreviewCert(null)}
        title="Certificate Preview"
        subtitle={previewCert?.course_title}
        size="xl"
        footer={
          previewCert && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setPreviewCert(null)}>
                Close
              </Button>
              <Button size="sm" onClick={() => printCertificatePdf(previewCert, learnerName)}>
                <Printer className="h-3.5 w-3.5" /> Print / Save PDF
              </Button>
            </>
          )
        }
      >
        {previewCert && (
          <div className="overflow-hidden rounded-xl border-4 border-navy-900 bg-white">
            <div className="h-1.5 w-full bg-brand-600" />
            <div className="m-3 rounded-lg border border-slate-200 p-6 text-center">
              <div className="inline-flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-600 text-white">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  EduLearn
                </span>
              </div>

              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-600">
                Certificate of Completion
              </p>
              <p className="mt-3 text-xs text-slate-500">Presented to</p>
              <p className="mt-1 inline-block border-b border-slate-300 px-6 pb-1 text-2xl font-bold text-slate-900">
                {learnerName}
              </p>
              <p className="mt-3 text-xs text-slate-500">for successfully completing</p>
              <p className="mt-1 text-base font-semibold text-slate-900">
                {previewCert.course_title}
              </p>

              <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4 text-left text-xs text-slate-500">
                <div className="space-y-1">
                  <p>
                    <strong className="text-slate-800">Issued:</strong>{' '}
                    {formatDate(previewCert.issued_at)}
                  </p>
                  <p className="break-all">
                    <strong className="text-slate-800">ID:</strong>{' '}
                    <span className="font-mono text-brand-700">
                      {previewCert.verification_code}
                    </span>
                  </p>
                </div>
                <img
                  src={getQrImageUrl(previewCert.verification_code)}
                  alt="QR Code"
                  className="h-18 w-18 rounded-md border border-slate-200 p-1"
                />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}