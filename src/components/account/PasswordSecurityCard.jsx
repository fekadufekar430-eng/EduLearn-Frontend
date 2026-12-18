import { useState } from 'react';
import { Shield, Eye, EyeOff, Loader2 } from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button } from '../common/UI';

export default function PasswordSecurityCard() {
  const toast = useToast();
  const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
  const [showPass, setShowPass] = useState({ current: false, next: false, confirm: false });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!passwords.current) {
      toast.error('Enter your current password.');
      return;
    }
    if (passwords.next.length < 8 || passwords.next.length > 30) {
      toast.error('New password must be between 8 and 30 characters.');
      return;
    }
    if (passwords.next !== passwords.confirm) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    if (passwords.current === passwords.next) {
      toast.error('New password must be different from your current password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.patch('/profile/password', {
        current_password: passwords.current,
        new_password: passwords.next,
      });
      setPasswords({ current: '', next: '', confirm: '' });
      toast.success(res.data?.message || 'Password updated.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not update password. Verify your current password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fields = [
    { key: 'current', label: 'Current password', placeholder: '••••••••', autoComplete: 'current-password' },
    { key: 'next', label: 'New password (8–30 chars)', placeholder: '••••••••', autoComplete: 'new-password' },
    { key: 'confirm', label: 'Confirm new password', placeholder: '••••••••', autoComplete: 'new-password' },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-5"
    >
      <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
          <Shield className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Password &amp; Security</h2>
          <p className="text-xs text-slate-500">Use a strong password between 8 and 30 characters</p>
        </div>
      </div>

      <div className="grid gap-3.5 md:grid-cols-3">
        {fields.map((field) => (
          <div key={field.key}>
            <label
              htmlFor={`sec-pass-${field.key}`}
              className="block text-xs font-medium text-slate-700"
            >
              {field.label}
            </label>
            <div className="relative mt-1">
              <input
                id={`sec-pass-${field.key}`}
                type={showPass[field.key] ? 'text' : 'password'}
                required
                autoComplete={field.autoComplete}
                minLength={field.key === 'current' ? undefined : 8}
                maxLength={field.key === 'current' ? undefined : 30}
                value={passwords[field.key]}
                onChange={(e) => setPasswords({ ...passwords, [field.key]: e.target.value })}
                placeholder={field.placeholder}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-sm outline-none transition focus:border-brand-600"
              />
              <button
                type="button"
                onClick={() => setShowPass((prev) => ({ ...prev, [field.key]: !prev[field.key] }))}
                aria-label={`Toggle ${field.label}`}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showPass[field.key] ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-end pt-1">
        <Button type="submit" size="sm" disabled={submitting}>
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Update Password
        </Button>
      </div>
    </form>
  );
}