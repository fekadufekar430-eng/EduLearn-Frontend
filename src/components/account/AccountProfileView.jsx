import { useRef, useState } from 'react';
import {
  Mail,
  Calendar,
  Edit3,
  Save,
  Camera,
  RotateCcw,
  Loader2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import api, { extractApiError } from '../../services/api';
import { formatDate, getAvatarUrl } from '../../utils/formatters';
import { Button, PageHeader } from '../common/UI';
import StatusBadge from '../common/StatusBadge';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2MB
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

export default function AccountProfileView({ title = 'Profile', roleLabel, children }) {
  const { user, refreshProfile, updateUser } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [form, setForm] = useState({
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    display_name: user?.display_name || user?.name || '',
    bio: user?.bio || '',
  });

  const handleToggleEdit = () => {
    if (!editing) {
      setForm({
        first_name: user?.first_name || '',
        last_name: user?.last_name || '',
        display_name: user?.display_name || user?.name || '',
        bio: user?.bio || '',
      });
    }
    setEditing((prev) => !prev);
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error('Please select a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      toast.error('Profile photo must be 2MB or smaller.');
      return;
    }

    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      await api.post('/uploads/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await refreshProfile();
      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to upload profile photo.'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleResetPhoto = async () => {
    setUploadingPhoto(true);
    try {
      const res = await api.patch('/profile/me', { avatar_url: null });
      if (res.data?.data) {
        updateUser(res.data.data);
      } else {
        await refreshProfile();
      }
      toast.success('Profile photo restored to default.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not reset profile photo.'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const firstName = form.first_name.trim();
    const lastName = form.last_name.trim();
    if (!firstName || !lastName) {
      toast.error('First name and last name are required.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await api.patch('/profile/me', {
        first_name: firstName,
        last_name: lastName,
        display_name: form.display_name.trim() || `${firstName} ${lastName}`,
        bio: form.bio.trim() || null,
      });
      if (res.data?.data) {
        updateUser(res.data.data);
      } else {
        await refreshProfile();
      }
      setEditing(false);
      toast.success('Profile saved.');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const avatarSrc = getAvatarUrl(user);

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        actions={
          <Button variant={editing ? 'secondary' : 'primary'} size="sm" onClick={handleToggleEdit}>
            {editing ? <X className="h-3.5 w-3.5" /> : <Edit3 className="h-3.5 w-3.5" />}
            {editing ? 'Cancel' : 'Edit Profile'}
          </Button>
        }
      />

      {/* Profile Identity Card */}
      <section className="rounded-xl border border-slate-200/80 bg-white p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative w-fit">
            <img
              src={avatarSrc}
              alt={user?.name || 'User'}
              className="h-20 w-20 rounded-full border border-slate-200 bg-slate-100 object-cover"
            />
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              title="Upload photo"
              aria-label="Upload profile photo"
              className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-brand-600 text-white transition hover:bg-brand-700 disabled:opacity-60 cursor-pointer"
            >
              {uploadingPhoto ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900">{user?.name}</h2>
              <StatusBadge status={user?.role_key || user?.role} label={roleLabel} />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                {user?.email}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Joined {formatDate(user?.created_at, 'Recently')}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-3.5 w-3.5" />
                {uploadingPhoto ? 'Uploading...' : 'Change photo'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={uploadingPhoto}
                onClick={handleResetPhoto}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </Button>
            </div>
          </div>
        </div>

        {/* Bio Display (when not editing) */}
        {!editing && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Bio</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {user?.bio || 'No bio added yet. Click Edit Profile to add a short introduction.'}
            </p>
          </div>
        )}

        {/* Inline Edit Form */}
        {editing && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-5 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2"
          >
            <div>
              <label htmlFor="profile-first-name" className="block text-xs font-medium text-slate-700">
                First name
              </label>
              <input
                id="profile-first-name"
                type="text"
                required
                maxLength={100}
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-600"
              />
            </div>

            <div>
              <label htmlFor="profile-last-name" className="block text-xs font-medium text-slate-700">
                Last name
              </label>
              <input
                id="profile-last-name"
                type="text"
                required
                maxLength={100}
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-600"
              />
            </div>

            <div>
              <label htmlFor="profile-display-name" className="block text-xs font-medium text-slate-700">
                Display name
              </label>
              <input
                id="profile-display-name"
                type="text"
                maxLength={150}
                value={form.display_name}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-600"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-medium text-slate-700">
                Email
              </label>
              <input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-700">
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Write a short bio..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none transition focus:border-brand-600"
              />
            </div>

            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={savingProfile}
                onClick={handleToggleEdit}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingProfile}>
                {savingProfile ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </section>

      {children}
    </div>
  );
}