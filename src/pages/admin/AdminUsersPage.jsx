import { useCallback, useEffect, useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Users,
  RefreshCw,
  X,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import useDebounce from '../../hooks/useDebounce';
import { formatDate, formatUserName, getAvatarUrl } from '../../utils/formatters';
import { Button, PageHeader, EmptyState } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import Modal from '../../components/common/Modal';
import { TableSkeleton } from '../../components/common/Skeleton';

const PAGE_SIZE = 10;

const ROLE_TABS = [
  { id: 'all', label: 'All' },
  { id: 'student', label: 'Students' },
  { id: 'instructor', label: 'Instructors' },
  { id: 'administrator', label: 'Admins' },
];

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [editingUser, setEditingUser] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter, statusFilter]);

  const loadUsers = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const params = {
          limit: PAGE_SIZE,
          offset: (page - 1) * PAGE_SIZE,
        };
        if (debouncedSearch.trim()) params.q = debouncedSearch.trim();
        if (roleFilter !== 'all') params.role = roleFilter;
        if (statusFilter !== 'all') params.status = statusFilter;

        const res = await api.get('/admin/users', { params });
        const payload = res.data?.data || {};
        const items = Array.isArray(payload.items) ? payload.items : [];
        const count = Number(payload.pagination?.total ?? items.length);

        setUsers(items);
        setTotal(count);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load users.'));
        if (!silent) {
          setUsers([]);
          setTotal(0);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, debouncedSearch, roleFilter, statusFilter, toast]
  );

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasActiveFilters = Boolean(
    search.trim() || roleFilter !== 'all' || statusFilter !== 'all'
  );

  const isSelfUser = (targetUser) => {
    if (!currentUser || !targetUser) return false;
    if (currentUser.id && Number(currentUser.id) === Number(targetUser.user_id)) return true;
    if (currentUser.email && targetUser.email) {
      return currentUser.email.toLowerCase() === targetUser.email.toLowerCase();
    }
    return false;
  };

  const openEditModal = (u) => {
    const roleKey = u.role_key || 'student';
    const statusKey = (u.status || 'active').toLowerCase();
    setEditingUser({
      user_id: u.user_id,
      email: u.email,
      name: formatUserName(u),
      isSelf: isSelfUser(u),
      role_key: roleKey,
      initialRole: roleKey,
      status: statusKey,
      initialStatus: statusKey,
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;

    const roleChanged = !editingUser.isSelf && editingUser.role_key !== editingUser.initialRole;
    const statusChanged = editingUser.status !== editingUser.initialStatus;

    if (!roleChanged && !statusChanged) {
      setEditingUser(null);
      return;
    }

    setSavingEdit(true);
    try {
      if (roleChanged) {
        await api.patch(`/admin/users/${editingUser.user_id}/role`, {
          role_key: editingUser.role_key,
        });
      }

      if (statusChanged) {
        await api.patch(`/admin/users/${editingUser.user_id}/status`, {
          status: editingUser.status,
        });
      }

      toast.success(
        roleChanged && editingUser.role_key === 'instructor'
          ? `${editingUser.name} promoted to Instructor. Active sessions revoked.`
          : roleChanged || editingUser.status !== 'active'
            ? `${editingUser.name} updated. Active sessions revoked.`
            : `${editingUser.name} updated.`
      );
      setEditingUser(null);
      await loadUsers({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update user.'));
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users"
        description="Manage learner accounts, assign instructor permissions, and control account status."
        actions={
          <>
            <span className="hidden text-xs font-medium text-slate-500 tabular-nums sm:inline">
              {total.toLocaleString()} {total === 1 ? 'user' : 'users'}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={refreshing}
              onClick={() => loadUsers({ silent: true })}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
            </Button>
          </>
        }
      />

      {/* Unified Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1">
          {ROLE_TABS.map((tab) => {
            const active = roleFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-brand-600 focus:bg-white"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </select>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-8 text-xs text-slate-800 outline-none transition focus:border-brand-600 focus:bg-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="No accounts match your current search or filter selection."
          action={
            hasActiveFilters && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSearch('');
                  setRoleFilter('all');
                  setStatusFilter('all');
                }}
              >
                Clear filters
              </Button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const displayName = formatUserName(u);
                  const self = isSelfUser(u);

                  return (
                    <tr key={u.user_id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={getAvatarUrl(u)}
                            alt={displayName}
                            className="h-8 w-8 rounded-full border border-slate-200/80 bg-slate-100 object-cover"
                          />
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-900">{displayName}</span>
                            {self && (
                              <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                You
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={u.role_key || 'student'} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={(u.status || 'active').toLowerCase()} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-500 tabular-nums">
                        {formatDate(u.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Button variant="secondary" size="sm" onClick={() => openEditModal(u)}>
                          Manage
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500 tabular-nums">
            <span>
              Showing {users.length} of {total.toLocaleString()}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="rounded-lg border border-slate-200 p-1.5 transition hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 font-medium text-slate-700">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="rounded-lg border border-slate-200 p-1.5 transition hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Role / Status Modal */}
      <Modal
        open={Boolean(editingUser)}
        onClose={() => !savingEdit && setEditingUser(null)}
        title={editingUser ? editingUser.name : ''}
        subtitle={editingUser ? editingUser.email : ''}
        size="sm"
      >
        {editingUser && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            {editingUser.isSelf && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>You cannot change your own administrator role here.</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700">Role</label>
              <select
                value={editingUser.role_key}
                disabled={editingUser.isSelf}
                onChange={(e) => setEditingUser({ ...editingUser, role_key: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60"
              >
                <option value="student">Student</option>
                <option value="instructor">Instructor (Can create &amp; manage courses)</option>
                <option value="administrator">Administrator</option>
              </select>
            </div>

            {!editingUser.isSelf &&
              editingUser.role_key === 'instructor' &&
              editingUser.initialRole !== 'instructor' && (
                <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs text-blue-900">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <span>
                    Promoting this user grants access to the Instructor Studio once they sign back
                    in and verify their email.
                  </span>
                </div>
              )}

            <div>
              <label className="block text-xs font-medium text-slate-700">Status</label>
              <select
                value={editingUser.status}
                onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="deactivated">Deactivated</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={savingEdit}
                onClick={() => setEditingUser(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={savingEdit}>
                {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}