import { useEffect, useState } from 'react';
import { Mail, Loader2, RefreshCw, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';

function getDismissKey(userId) {
  return `edulearn_verify_banner_dismissed_${userId}`;
}

export default function EmailVerificationBanner({ constrained = false }) {
  const { user, isAuthenticated, refreshProfile } = useAuth();
  const toast = useToast();

  const [dismissed, setDismissed] = useState(false);
  const [resendingEmail, setResendingEmail] = useState(false);
  const [checkingVerify, setCheckingVerify] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (!user?.id) {
      setDismissed(false);
      return;
    }
    try {
      setDismissed(sessionStorage.getItem(getDismissKey(user.id)) === '1');
    } catch {
      setDismissed(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  if (!isAuthenticated || !user || user.email_verified !== false || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(getDismissKey(user.id), '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleResendVerification = async () => {
    if (!user?.email || resendingEmail || resendCooldown > 0) return;
    setResendingEmail(true);
    try {
      await api.post('/auth/verify-email/resend', { email: user.email });
      setResendCooldown(60);
      toast.success(`Verification link sent to ${user.email}. Check your inbox.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not resend verification email.'));
    } finally {
      setResendingEmail(false);
    }
  };

  const handleCheckVerified = async () => {
    if (checkingVerify) return;
    setCheckingVerify(true);
    try {
      const updated = await refreshProfile();
      if (updated?.email_verified) {
        toast.success('Your email address is verified!');
      } else {
        toast.info('Not verified yet — click the link we sent to your email.');
      }
    } catch {
      toast.error('Could not check verification status right now.');
    } finally {
      setCheckingVerify(false);
    }
  };

  return (
    <div className="border-b border-amber-200/80 bg-amber-50/90">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs text-amber-900 sm:px-6 ${
          constrained ? 'mx-auto max-w-7xl lg:px-8' : ''
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Mail className="h-4 w-4 shrink-0 text-amber-600" />
          <p className="truncate">
            <span className="font-semibold">Verify your email:</span> We sent a confirmation link to{' '}
            <span className="font-medium">{user.email}</span>.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={resendingEmail || resendCooldown > 0}
            onClick={handleResendVerification}
            className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100/70 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {resendingEmail ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" /> Sending...
              </>
            ) : resendCooldown > 0 ? (
              <>Resend ({resendCooldown}s)</>
            ) : (
              <>Resend link</>
            )}
          </button>

          <button
            type="button"
            disabled={checkingVerify}
            onClick={handleCheckVerified}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-amber-800 transition hover:bg-amber-200/50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3 w-3 ${checkingVerify ? 'animate-spin' : ''}`} />
            <span>I&apos;ve verified</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss verification notice"
            className="rounded-md p-1 text-amber-700/70 transition hover:bg-amber-200/50 hover:text-amber-900 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}