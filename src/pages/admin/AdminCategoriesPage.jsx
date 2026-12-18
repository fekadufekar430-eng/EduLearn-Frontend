import { useCallback, useEffect, useState } from 'react';
import {
  FolderTree,
  Edit2,
  Trash2,
  Check,
  X,
  Loader2,
  Power,
  Plus,
  RefreshCw,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Button, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { SkeletonLine } from '../../components/common/Skeleton';

export default function AdminCategoriesPage() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Inline edit state
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [editingDescription, setEditingDescription] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/categories');
      const raw = res.data?.data;
      setCategories(Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : []);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to load categories.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (trimmedName.length < 2) {
      toast.error('Category name must be at least 2 characters.');
      return;
    }

    setCreating(true);
    try {
      const payload = { name: trimmedName };
      if (newDescription.trim()) payload.description = newDescription.trim();
      await api.post('/categories', payload);
      setNewName('');
      setNewDescription('');
      toast.success(`Category "${trimmedName}" created.`);
      await loadCategories();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to create category.'));
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (cat) => {
    const id = cat.category_id ?? cat.id;
    setEditingId(id);
    setEditingName(cat.name || '');
    setEditingDescription(cat.description || '');
  };

  const saveEdit = async (categoryId) => {
    const trimmedName = editingName.trim();
    if (trimmedName.length < 2) {
      toast.error('Category name must be at least 2 characters.');
      return;
    }

    setBusyId(categoryId);
    try {
      await api.patch(`/categories/${categoryId}`, {
        name: trimmedName,
        description: editingDescription.trim() || null,
      });
      setEditingId(null);
      toast.success('Category updated.');
      await loadCategories();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update category.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (cat) => {
    const categoryId = cat.category_id ?? cat.id;
    const currentlyActive = cat.is_active === undefined ? true : Boolean(cat.is_active);

    setBusyId(categoryId);
    try {
      await api.patch(`/categories/${categoryId}`, { is_active: !currentlyActive });
      toast.success(
        `"${cat.name}" marked as ${!currentlyActive ? 'active' : 'inactive'}.`
      );
      await loadCategories();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update category status.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const categoryId = deleteTarget.category_id ?? deleteTarget.id;

    setBusyId(categoryId);
    try {
      await api.delete(`/categories/${categoryId}`);
      toast.success(`Category "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      await loadCategories();
    } catch (err) {
      toast.error(
        extractApiError(err, 'Could not delete category. It may still be linked to courses.')
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Categories"
        actions={
          <>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {categories.length} total
            </span>
            <Button variant="secondary" size="sm" onClick={loadCategories}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Categories List */}
        <section className="rounded-xl border border-slate-200/80 bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <span>Category</span>
            <span>Status &amp; Actions</span>
          </div>

          {loading ? (
            <div className="divide-y divide-slate-100 p-5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="space-y-2 py-3 first:pt-0 last:pb-0">
                  <SkeletonLine className="h-4 w-44" />
                  <SkeletonLine className="h-3 w-72" />
                </div>
              ))}
            </div>
          ) : categories.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={FolderTree}
                title="No categories yet"
                description="Create your first category using the form on the right."
              />
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {categories.map((cat) => {
                const categoryId = cat.category_id ?? cat.id;
                const isActive = cat.is_active === undefined ? true : Boolean(cat.is_active);
                const courseCount = Number(cat.course_count ?? cat.courses_count ?? 0);
                const isEditing = editingId === categoryId;
                const isBusy = busyId === categoryId;

                return (
                  <li
                    key={categoryId}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 text-sm transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                        <FolderTree className="h-4 w-4" />
                      </div>

                      {isEditing ? (
                        <div className="flex-1 space-y-2">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            placeholder="Category name"
                            className="w-full rounded-lg border border-brand-600 bg-white px-2.5 py-1.5 text-xs outline-none"
                          />
                          <input
                            type="text"
                            value={editingDescription}
                            onChange={(e) => setEditingDescription(e.target.value)}
                            placeholder="Description (optional)"
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-brand-600"
                          />
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => saveEdit(categoryId)}
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              Save
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => setEditingId(null)}
                            >
                              <X className="h-3.5 w-3.5" /> Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-slate-900">
                              {cat.name}
                            </span>
                            {cat.slug && (
                              <span className="font-mono text-[11px] text-slate-400">
                                /{cat.slug}
                              </span>
                            )}
                          </div>
                          {cat.description && (
                            <p className="mt-0.5 truncate text-xs text-slate-500">
                              {cat.description}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex shrink-0 items-center gap-2.5 self-end sm:self-center">
                        {courseCount > 0 && (
                          <span className="text-xs text-slate-500 tabular-nums">
                            {courseCount} {courseCount === 1 ? 'course' : 'courses'}
                          </span>
                        )}
                        <StatusBadge
                          status={isActive ? 'active' : 'deactivated'}
                          label={isActive ? 'Active' : 'Inactive'}
                        />
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(cat)}
                            title={isActive ? 'Deactivate' : 'Activate'}
                            aria-label={isActive ? 'Deactivate category' : 'Activate category'}
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Power className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => startEdit(cat)}
                            title="Edit"
                            aria-label="Edit category"
                            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 disabled:opacity-40 cursor-pointer"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setDeleteTarget(cat)}
                            title="Delete"
                            aria-label="Delete category"
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Create Category Form */}
        <section className="h-fit rounded-xl border border-slate-200/80 bg-white p-5 lg:col-span-4">
          <h2 className="text-sm font-semibold text-slate-900">New Category</h2>

          <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
            <div>
              <label htmlFor="cat-name" className="block text-xs font-medium text-slate-700">
                Name *
              </label>
              <input
                id="cat-name"
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Web Development"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-600"
              />
            </div>

            <div>
              <label htmlFor="cat-desc" className="block text-xs font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="cat-desc"
                rows={3}
                maxLength={500}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Short summary for learners..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm outline-none transition focus:border-brand-600"
              />
            </div>

            <Button type="submit" size="sm" disabled={creating} className="w-full">
              {creating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Create Category
            </Button>
          </form>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !busyId && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete category?"
        message={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}"? Categories with linked courses cannot be removed.`
            : ''
        }
        confirmLabel="Delete"
        loading={Boolean(busyId)}
      />
    </div>
  );
}