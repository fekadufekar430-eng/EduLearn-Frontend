import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getPostAuthPath } from '../../routes/GuestRoute';
import { evaluatePassword } from '../../utils/passwordRules';
import PasswordStrengthMeter from '../../components/common/PasswordStrengthMeter';
import AuthShell from './AuthShell';
import GoogleAuthButton from './GoogleAuthButton';
import { Button } from '../../components/common/UI';

export default function RegisterPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, loginWithGoogle } = useAuth();
  const passwordInputRef = useRef(null);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [error, setError] = useState('');

  const busy = submitting || googleSubmitting;
  const fullName = `${form.firstName} ${form.lastName}`.trim();
  const passwordCheck = evaluatePassword(form.password, {
    email: form.email,
    name: fullName,
  });

  const passwordHasError = attemptedSubmit && !passwordCheck.allPassed;
  const confirmMismatch =
    Boolean(form.confirmPassword) && form.password !== form.confirmPassword;
  const confirmHasError =
    (attemptedSubmit && form.password !== form.confirmPassword) || confirmMismatch;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAttemptedSubmit(true);

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim();

    if (!firstName || !lastName || !email) {
      setError('First name, last name, and email are required.');
      return;
    }

    if (!passwordCheck.allPassed) {
      setError('Your password is too weak. Meet all highlighted requirements.');
      passwordInputRef.current?.focus();
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const signedInUser = await register({
        firstName,
        lastName,
        email,
        password: form.password,
        role: 'student',
      });

      toast.success(
        signedInUser.email_verified
          ? 'Welcome to EduLearn! Your account is ready.'
          : signedInUser.email_sent
            ? 'Welcome! We sent a verification link to your email.'
            : 'Welcome to EduLearn! Please verify your email from the banner above.'
      );

      navigate(getPostAuthPath(signedInUser, location.state), { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Registration failed. Check your details and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential) => {
    setError('');
    setGoogleSubmitting(true);
    try {
      const signedInUser = await loginWithGoogle({
        credential,
        role: 'student',
      });
      toast.success(
        signedInUser.is_new_user
          ? 'Welcome to EduLearn! Your account is ready.'
          : 'Signed in with Google.'
      );
      navigate(getPostAuthPath(signedInUser, location.state), { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Google sign-up failed. Please try again.'));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start learning with interactive courses and verifiable certificates"
      maxWidth="max-w-md"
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

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* First & Last Name */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="register-first-name" className="block text-xs font-medium text-slate-700">
              First name
            </label>
            <div className="relative mt-1">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="register-first-name"
                type="text"
                required
                disabled={busy}
                maxLength={100}
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                placeholder="Abebe"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600 disabled:bg-slate-50"
              />
            </div>
          </div>

          <div>
            <label htmlFor="register-last-name" className="block text-xs font-medium text-slate-700">
              Last name
            </label>
            <div className="relative mt-1">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="register-last-name"
                type="text"
                required
                disabled={busy}
                maxLength={100}
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                placeholder="Kebede"
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600 disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Email */}
        <div>
          <label htmlFor="register-email" className="block text-xs font-medium text-slate-700">
            Email
          </label>
          <div className="relative mt-1">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-email"
              type="email"
              required
              disabled={busy}
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-600 disabled:bg-slate-50"
            />
          </div>
        </div>

        {/* Passwords */}
        <div className="space-y-2">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="register-pass" className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1">
                <Lock
                  className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                    passwordHasError ? 'text-red-500' : 'text-slate-400'
                  }`}
                />
                <input
                  ref={passwordInputRef}
                  id="register-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={busy}
                  maxLength={64}
                  autoComplete="new-password"
                  aria-invalid={passwordHasError}
                  value={form.password}
                  onChange={(e) => {
                    setForm({ ...form, password: e.target.value });
                    if (error) setError('');
                  }}
                  placeholder="Create password"
                  className={`w-full rounded-lg border bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder-slate-400 outline-none transition disabled:bg-slate-50 ${
                    passwordHasError
                      ? 'border-red-500 ring-2 ring-red-500/15 focus:border-red-600'
                      : 'border-slate-200 focus:border-brand-600'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="register-confirm" className="block text-xs font-medium text-slate-700">
                Confirm
              </label>
              <div className="relative mt-1">
                <Lock
                  className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                    confirmHasError ? 'text-red-500' : 'text-slate-400'
                  }`}
                />
                <input
                  id="register-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  disabled={busy}
                  maxLength={64}
                  autoComplete="new-password"
                  aria-invalid={confirmHasError}
                  value={form.confirmPassword}
                  onChange={(e) => {
                    setForm({ ...form, confirmPassword: e.target.value });
                    if (error) setError('');
                  }}
                  placeholder="Re-enter"
                  className={`w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 outline-none transition disabled:bg-slate-50 ${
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
          </div>

          <PasswordStrengthMeter
            password={form.password}
            email={form.email}
            name={fullName}
            showErrors={attemptedSubmit}
          />
        </div>

        <Button type="submit" disabled={busy} className="w-full">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Creating account...
            </>
          ) : (
            <>
              Create account <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <GoogleAuthButton
        text="signup_with"
        disabled={busy}
        onCredential={handleGoogleCredential}
        onError={setError}
      />

      <p className="mt-4 text-center text-[11px] text-slate-400">
        Instructor access is granted by platform administrators.
      </p>

      <p className="mt-4 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
        Already have an account?{' '}
        <Link
          to="/login"
          state={location.state}
          className="font-medium text-brand-600 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}