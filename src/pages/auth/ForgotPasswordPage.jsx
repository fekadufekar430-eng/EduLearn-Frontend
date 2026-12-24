import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Mail,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowLeft,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { evaluatePassword } from '../../utils/passwordRules';
import PasswordStrengthMeter from '../../components/common/PasswordStrengthMeter';
import AuthShell from './AuthShell';
import { Button } from '../../components/common/UI';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const urlToken = searchParams.get('token') || '';
  const passwordInputRef = useRef(null);

  const [step, setStep] = useState(() => (urlToken ? 'reset' : 'request')); // 'request' | 'reset' | 'done'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(urlToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [attemptedResetSubmit, setAttemptedResetSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');
  const [error, setError] = useState('');

  const passwordCheck = evaluatePassword(newPassword, { email });
  const passwordHasError = attemptedResetSubmit && !passwordCheck.allPassed;
  const confirmMismatch = Boolean(confirmPassword) && newPassword !== confirmPassword;
  const confirmHasError =
    (attemptedResetSubmit && newPassword !== confirmPassword) || confirmMismatch;

  const handleRequest = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setError('');
    setSubmitting(true);
    try {
      const res = await api.post('/auth/password/forgot', { email: email.trim() });
      const data = res.data?.data || {};
      const msg =
        data.message ||
        res.data?.message ||
        'If an account exists for this email, reset instructions have been sent.';
      setInfoMessage(msg);
      if (data.reset_token) {
        setToken(data.reset_token);
      }
      toast.info('Reset instructions sent.');
      setStep('reset');
    } catch (err) {
      setError(extractApiError(err, 'Could not process password reset request.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setAttemptedResetSubmit(true);

    if (!token.trim()) {
      setError('Enter the reset token from your email.');
      return;
    }
    if (!passwordCheck.allPassed) {
      setError('Your new password is too weak. Meet all highlighted requirements.');
      passwordInputRef.current?.focus();
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/password/reset', {
        token: token.trim(),
        password: newPassword,
      });
      toast.success('Password updated.');
      setStep('done');
    } catch (err) {
      setError(extractApiError(err, 'Reset token is invalid or expired.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={step === 'done' ? 'Password updated' : 'Reset password'}
      subtitle={
        step === 'request'
          ? 'Enter your email to receive a reset token'
          : step === 'reset'
            ? 'Enter your token and choose a strong new password'
            : 'You can now sign in with your new password'
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {step === 'request' && (
        <form onSubmit={handleRequest} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-medium text-slate-700">
              Email
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600"
              />
            </div>
          </div>

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Sending...
              </>
            ) : (
              'Send reset link'
            )}
          </Button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={handleReset} noValidate className="space-y-4">
          {infoMessage && (
            <p className="rounded-lg border border-blue-200/80 bg-blue-50/70 px-3 py-2 text-xs text-blue-800">
              {infoMessage}
            </p>
          )}

          <div>
            <label htmlFor="reset-token" className="block text-xs font-medium text-slate-700">
              Reset token
            </label>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="reset-token"
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste one-time token"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 font-mono text-xs text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reset-new-pass" className="block text-xs font-medium text-slate-700">
              New password
            </label>
            <div className="relative mt-1">
              <Lock
                className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                  passwordHasError ? 'text-red-500' : 'text-slate-400'
                }`}
              />
              <input
                ref={passwordInputRef}
                id="reset-new-pass"
                type={showPassword ? 'text' : 'password'}
                required
                maxLength={64}
                autoComplete="new-password"
                aria-invalid={passwordHasError}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Create strong password"
                className={`w-full rounded-lg border bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder-slate-400 outline-none transition ${
                  passwordHasError
                    ? 'border-red-500 ring-2 ring-red-500/15 focus:border-red-600'
                    : 'border-slate-200 focus:border-brand-600'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="reset-confirm-pass"
              className="block text-xs font-medium text-slate-700"
            >
              Confirm password
            </label>
            <div className="relative mt-1">
              <Lock
                className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                  confirmHasError ? 'text-red-500' : 'text-slate-400'
                }`}
              />
              <input
                id="reset-confirm-pass"
                type={showPassword ? 'text' : 'password'}
                required
                maxLength={64}
                autoComplete="new-password"
                aria-invalid={confirmHasError}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Re-enter new password"
                className={`w-full rounded-lg border bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder-slate-400 outline-none transition ${
                  confirmHasError
                    ? 'border-red-500 ring-2 ring-red-500/15 focus:border-red-600'
                    : 'border-slate-200 focus:border-brand-600'
                }`}
              />
            </div>
            {confirmHasError && (
              <p className="mt-1 text-[11px] font-medium text-red-600">
                Passwords do not match.
              </p>
            )}
          </div>

          <PasswordStrengthMeter
            password={newPassword}
            email={email}
            showErrors={attemptedResetSubmit}
          />

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Updating...
              </>
            ) : (
              'Update password'
            )}
          </Button>
        </form>
      )}

      {step === 'done' && (
        <div className="space-y-4 py-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <Link to="/login" className="block">
            <Button className="w-full">Sign in</Button>
          </Link>
        </div>
      )}

      {step !== 'done' && (
        <div className="mt-5 border-t border-slate-100 pt-4 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to sign in
          </Link>
        </div>
      )}
    </AuthShell>
  );
}