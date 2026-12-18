import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  XCircle,
  Search,
  Award,
  AlertCircle,
  Loader2,
  Printer,
  CheckCircle2,
  GraduationCap,
  Calendar,
  Hash,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { formatDate } from '../../utils/formatters';
import { Button } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';

function getQrImageUrl(code) {
  const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(code)}`;
  return `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(verifyUrl)}`;
}

function printCertificatePdf(cert) {
  const qrUrl = getQrImageUrl(cert.verification_code);
  const issueDate = formatDate(cert.issued_at, 'N/A');
  const printWin = window.open('', '_blank', 'width=1060,height=760');
  if (!printWin) return;

  printWin.document.write(`<!DOCTYPE html>
<html>
<head>
  <title>EduLearn Certificate - ${cert.learner_name}</title>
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
      <div class="learner">${cert.learner_name}</div>
      <p class="lead">has successfully completed all lessons, exercises, and assessments for</p>
      <div class="course">${cert.course_title}</div>
      <div class="footer">
        <div class="meta">
          <div><strong>Issued Date:</strong> ${issueDate}</div>
          <div><strong>Status:</strong> Verified &amp; Active</div>
          <div><strong>Certificate ID:</strong> <span class="code">${cert.verification_code}</span></div>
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

export default function VerifyCertificatePage() {
  const { code: urlCode } = useParams();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(urlCode || '');
  const [loading, setLoading] = useState(() => Boolean(urlCode));
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setInputCode(urlCode || '');
    if (!urlCode) return undefined;

    let active = true;
    setLoading(true);
    setError('');

    api
      .get(`/certificates/verify/${encodeURIComponent(urlCode)}`)
      .then((res) => {
        if (!active) return;
        setResult(res.data?.data || null);
      })
      .catch((err) => {
        if (!active) return;
        setResult(null);
        setError(extractApiError(err, 'Unable to verify this certificate code.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [urlCode]);

  const handleVerify = (e) => {
    e.preventDefault();
    const cleaned = inputCode.trim();
    if (!cleaned) return;

    if (cleaned.length < 32 || cleaned.length > 64) {
      setError('Verification code must be between 32 and 64 characters.');
      setResult(null);
      return;
    }

    setError('');
    setLoading(true);
    setResult(null);

    if (cleaned === urlCode) {
      api
        .get(`/certificates/verify/${encodeURIComponent(cleaned)}`)
        .then((res) => setResult(res.data?.data || null))
        .catch((err) => {
          setResult(null);
          setError(extractApiError(err, 'Unable to verify this certificate code.'));
        })
        .finally(() => setLoading(false));
      return;
    }

    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  const cert = result?.certificate || null;

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-surface">
      {/* Registry Search Header */}
      <section className="border-b border-slate-200/80 bg-white py-10">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-brand-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Verify Certificate
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            Enter a 32–64 character EduLearn verification code to confirm its authenticity.
          </p>

          <form
            onSubmit={handleVerify}
            className="mx-auto mt-6 flex max-w-xl flex-col gap-2 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder="Paste verification code..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 font-mono text-xs text-slate-900 outline-none transition focus:border-brand-600"
              />
            </div>
            <Button type="submit" disabled={loading} size="sm" className="shrink-0">
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Verify
            </Button>
          </form>
        </div>
      </section>

      {/* Output Area */}
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center rounded-xl border border-slate-200/80 bg-white py-14 text-xs text-slate-500">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-brand-600" />
            Checking certificate registry...
          </div>
        )}

        {!loading && result && (
          <div>
            {result.status === 'not_found' ? (
              <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
                <XCircle className="mx-auto h-10 w-10 text-red-500" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  Certificate Not Found
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  No record matches{' '}
                  <span className="break-all font-mono font-medium text-red-600">
                    {urlCode || inputCode}
                  </span>
                  .
                </p>
              </div>
            ) : result.status === 'revoked' ? (
              <div className="rounded-xl border border-amber-200 bg-white p-8 text-center">
                <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
                <h2 className="mt-3 text-base font-semibold text-slate-900">
                  Certificate Revoked
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Certificate{' '}
                  <span className="break-all font-mono font-medium text-amber-700">
                    {cert?.verification_code}
                  </span>{' '}
                  issued to <strong>{cert?.learner_name}</strong> for{' '}
                  <strong>{cert?.course_title}</strong> has been revoked.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-emerald-950">
                        Verified Authentic Credential
                      </span>
                      <StatusBadge status="valid" />
                    </div>
                  </div>
                  <Button size="sm" onClick={() => printCertificatePdf(cert)}>
                    <Printer className="h-3.5 w-3.5" /> Print / Save PDF
                  </Button>
                </div>

                {/* Official Framed Certificate */}
                <div className="overflow-hidden rounded-xl border-4 border-navy-900 bg-white">
                  <div className="h-1.5 w-full bg-brand-600" />
                  <div className="m-4 rounded-lg border border-slate-200 p-6 sm:p-10">
                    <div className="flex flex-col items-center text-center">
                      <div className="inline-flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-600 text-white">
                          <GraduationCap className="h-4 w-4" />
                        </div>
                        <span className="text-base font-bold uppercase tracking-wider text-slate-900">
                          EduLearn
                        </span>
                      </div>

                      <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-600">
                        Certificate of Completion
                      </p>

                      <p className="mt-5 text-xs text-slate-500">Presented to</p>
                      <h3 className="mt-1.5 border-b border-slate-300 px-8 pb-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                        {cert?.learner_name}
                      </h3>

                      <p className="mt-4 text-xs text-slate-500">
                        for successfully completing all lessons, labs, and assessments for
                      </p>
                      <p className="mt-1.5 max-w-xl text-lg font-semibold text-slate-900 sm:text-xl">
                        {cert?.course_title}
                      </p>
                    </div>

                    <div className="mt-8 grid gap-6 border-t border-slate-100 pt-5 sm:grid-cols-12 sm:items-end">
                      <div className="space-y-2 text-xs text-slate-600 sm:col-span-6">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>
                            <strong className="text-slate-800">Issued:</strong>{' '}
                            {formatDate(cert?.issued_at)}
                          </span>
                        </div>
                        <div className="flex items-start gap-2">
                          <Hash className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="break-all">
                            <strong className="text-slate-800">ID:</strong>{' '}
                            <span className="font-mono text-brand-700">
                              {cert?.verification_code}
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-center sm:col-span-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-brand-600">
                          <Award className="h-6 w-6" />
                        </div>
                        <span className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Verified
                        </span>
                      </div>

                      <div className="flex flex-col items-center sm:col-span-3 sm:items-end">
                        <img
                          src={getQrImageUrl(cert?.verification_code)}
                          alt="Verification QR Code"
                          className="h-20 w-20 rounded-md border border-slate-200 bg-white p-1"
                        />
                        <span className="mt-1 text-[10px] text-slate-400">Scan to verify</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}