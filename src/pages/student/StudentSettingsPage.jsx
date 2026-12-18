import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Mail,
  CheckCircle2,
  Shield,
  LogOut,
  Loader2,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';
import PasswordSecurityCard from '../../components/account/PasswordSecurityCard';
import { Button, Badge, PageHeader } from '../../components/common/UI';

export default function StudentSettingsPage() {
  const { user, logout, refreshProfile } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';
  const toast = useToast();
  const navigate = useNavigate();

  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleResendVerification = async () => {
    if (!user?.email || resending || cooldown > 0) return;
    setResending(true);
    try {
      await api.post('/auth/verify-email/resend', { email: user.email });
      setCooldown(60);
      toast.success(`Verification link sent to ${user.email}.`);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not send verification email.'));
    } finally {
      setResending(false);
    }
  };

  const handleRefreshStatus = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const updated = await refreshProfile();
      if (updated?.email_verified) {
        toast.success('Email address verified!');
      } else {
        toast.info('Email is not verified yet. Check your inbox for the verification link.');
      }
    } catch {
      toast.error('Could not check verification status right now.');
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    navigate('/', { replace: true });
    await logout();
    toast.success('You have been signed out.');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your account password, email verification, and active session."
      />

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Password & Security */}
        <div className="lg:col-span-7">
          <PasswordSecurityCard />
        </div>

        {/* Right: Email Verification & Active Session */}
        <div className="space-y-5 lg:col-span-5">
          {/* Email & Verification */}
          <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                  <Mail className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-slate-900">Email &amp; Verification</h2>
              </div>
              <Badge color={user?.email_verified ? 'green' : 'yellow'}>
                {user?.email_verified ? 'Verified' : 'Unverified'}
              </Badge>
            </div>

            <div className="space-y-1 text-xs">
              <p className="text-slate-500">Account email</p>
              <p className="font-semibold text-slate-900">{user?.email || '—'}</p>
            </div>

            {user?.email_verified ? (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Your email address is confirmed.</span>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-slate-500">
                  Verify your email address to secure your account and unlock official completion
                  certificates.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={resending || cooldown > 0}
                    onClick={handleResendVerification}
                  >
                    {resending ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" /> Sending...
                      </>
                    ) : cooldown > 0 ? (
                      `Resend (${cooldown}s)`
                    ) : (
                      'Resend verification link'
                    )}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={checking}
                    onClick={handleRefreshStatus}
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                    <span>Refresh status</span>
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Account Role & Active Session */}
          <section className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                <Shield className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-slate-900">Session &amp; Access</h2>
            </div>

            <dl className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Role</dt>
                <dd className="font-medium capitalize text-slate-900">
                  {isAdmin ? 'Administrator' : user?.role || 'Student'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500">Account status</dt>
                <dd className="capitalize">
                  <Badge color={user?.status === 'active' ? 'green' : 'slate'}>
                    {user?.status || 'active'}
                  </Badge>
                </dd>
              </div>
            </dl>

            <div className="space-y-2 border-t border-slate-100 pt-3">
              {isAdmin && (
                <Link to="/admin/settings" className="block">
                  <Button variant="secondary" size="sm" className="w-full">
                    <span>Platform Settings &amp; Audit Logs</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              )}
              <Button
                variant="secondary"
                size="sm"
                className="w-full text-red-600 hover:border-red-200 hover:bg-red-50"
                onClick={handleSignOut}
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out of this session
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}