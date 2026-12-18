import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  MailCheck,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import AuthShell from './AuthShell';
import { Button } from '../../components/common/UI';

// Deduplicate one-time token verification across React StrictMode double-mounts
const verificationRequests = new Map();

function verifyTokenOnce(token) {
  if (!verificationRequests.has(token)) {
    const promise = api.post('/auth/verify-email', { token }).catch((err) => {
      verificationRequests.delete(token);
      throw err;
    });
    verificationRequests.set(token, promise);
  }
  return verificationRequests.get(token);
}

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const { user, isAuthenticated, refreshProfile } = useAuth();
  const toast = useToast();

  // status: 'idle' | 'verifying' | 'verified' | 'error'
  const [status, setStatus] = useState(token ? 'verifying' : 'idle');
  const [errorMessage, setErrorMessage] = useState('');
  const syncedRef = useRef(false);

  // Resend form state
  const [email, setEmail] = useState(user?.email || '');
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState('');
  const [resendError, setResendError] = useState('');

  useEffect(() => {
    if (user?.email && !email) {
      setEmail(user.email);
    }
  }, [user?.email, email]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // 1. Verify token once whenever the URL token changes
  useEffect(() => {
    if (!token) {
      setStatus('idle');
      return undefined;
    }

    let active = true;
    syncedRef.current = false;
    setStatus('verifying');
    setErrorMessage('');

    verifyTokenOnce(token)
      .then(() => {
        if (!active) return;
        setStatus('verified');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setErrorMessage(
          extractApiError(err, 'This verification link is invalid or has expired.')
        );
      });

    return () => {
      active = false;
    };
  }, [token]);

  // 2. Sync authenticated user profile once after verification succeeds (removes banner immediately)
  useEffect(() => {
    if (
      status === 'verified' &&
      isAuthenticated &&
      user?.email_verified === false &&
      !syncedRef.current
    ) {
      syncedRef.current = true;
      refreshProfile().catch(() => {
        // Non-blocking profile sync
      });
    }
  }, [status, isAuthenticated, user?.email_verified, refreshProfile]);

  const handleResend = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || resending || cooldown > 0) return;

    setResending(true);
    setResendError('');
    setResendMessage('');
    try {
      const res = await api.post('/auth/verify-email/resend', { email: cleanEmail });
      const msg =
        res.data?.data?.message ||
        'If your account needs verification, a new link has been sent to your email.';
      setResendMessage(msg);
      setCooldown(60);
      toast.success('Verification email sent. Check your inbox.');
    } catch (err) {
      setResendError(extractApiError(err, 'Could not resend verification email right now.'));
    } finally {
      setResending(false);
    }
  };

  const dashboardPath = user?.role ? `/${user.role}` : '/student';
  const primaryDestination = !isAuthenticated
    ? '/login'
    : user?.role === 'student'
      ? '/'
      : dashboardPath;
  const primaryCtaLabel = !isAuthenticated
    ? 'Sign in to EduLearn'
    : user?.role === 'student'
      ? 'Continue to EduLearn'
      : 'Go to Dashboard';

  if (status === 'verifying') {
    return (
      <AuthShell title="Verifying your email" subtitle="Please wait a moment...">
        <div className="flex flex-col items-center py-6 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
          <p className="mt-3 text-xs text-slate-500">Confirming your verification link...</p>
        </div>
      </AuthShell>
    );
  }

  // Show verified confirmation both after token verification and when an already-verified user visits /verify-email
  if (status === 'verified' || (!token && isAuthenticated && user?.email_verified)) {
    return (
      <AuthShell
        title="Email verified"
        subtitle="Your EduLearn email address is confirmed"
      >
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Thank you for confirming your email address. Your account is secured and ready for
            courses and verifiable completion certificates.
          </p>
          <div className="space-y-2 pt-1">
            <Link to={primaryDestination} className="block">
              <Button className="w-full">
                {primaryCtaLabel} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            {isAuthenticated && user?.role === 'student' && (
              <Link to="/student" className="block">
                <Button variant="secondary" className="w-full">
                  Open My Learning
                </Button>
              </Link>
            )}
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={status === 'error' ? 'Verification link unavailable' : 'Verify your email'}
      subtitle={
        status === 'error'
          ? 'Request a fresh confirmation link below'
          : 'Enter your email address to receive a new verification link'
      }
      maxWidth="max-w-md"
    >
      {status === 'error' && errorMessage && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {resendError && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{resendError}</span>
        </div>
      )}

      {resendMessage && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-800">
          <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{resendMessage}</span>
        </div>
      )}

      <form onSubmit={handleResend} className="space-y-4">
        <div>
          <label htmlFor="verify-resend-email" className="block text-xs font-medium text-slate-700">
            Account email
          </label>
          <div className="relative mt-1">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="verify-resend-email"
              type="email"
              required
              disabled={resending}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600 disabled:bg-slate-50"
            />
          </div>
        </div>

        <Button type="submit" disabled={resending || cooldown > 0} className="w-full">
          {resending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Sending link...
            </>
          ) : cooldown > 0 ? (
            <>
              <RefreshCw className="h-3.5 w-3.5" /> Resend available in {cooldown}s
            </>
          ) : (
            <>
              Send verification email <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        {isAuthenticated ? (
          <Link to={dashboardPath} className="font-medium text-brand-600 hover:underline">
            Return to Dashboard
          </Link>
        ) : (
          <>
            Already verified?{' '}
            <Link to="/login" className="font-medium text-brand-600 hover:underline">
              Sign in
            </Link>
          </>
        )}
      </div>
    </AuthShell>
  );
}