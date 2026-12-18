import { useCallback, useEffect, useState } from 'react';
import {
  Sliders,
  History,
  Shield,
  Loader2,
  Save,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api, { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, formatActionLabel, formatEntityLabel } from '../../utils/formatters';
import { Button, Badge, PageHeader, EmptyState } from '../../components/common/UI';
import { TableSkeleton, SkeletonLine } from '../../components/common/Skeleton';
import PasswordSecurityCard from '../../components/account/PasswordSecurityCard';

const LOGS_PAGE_SIZE = 10;

const TABS = [
  { id: 'platform', label: 'Platform Config', icon: Sliders },
  { id: 'audit', label: 'Audit Logs', icon: History },
  { id: 'security', label: 'Account Security', icon: Shield },
];

const SETTING_META = {
  'course.require_review_before_publish': {
    title: 'Require Admin Approval Before Publishing',
    description:
      'Instructor courses enter Pending Review until approved by an administrator. Administrator-created courses publish immediately.',
  },
  'registration.enabled': {
    title: 'Public Student Registration',
    description: 'Allow new learners to create accounts from the public registration page.',
  },
  'registration.require_email_verification': {
    title: 'Require Email Verification',
    description: 'Send a confirmation email to newly registered users to verify their address.',
  },
  'session.lifetime_minutes': {
    title: 'Session Lifetime (Minutes)',
    description: 'Duration before an active user login session expires automatically.',
  },
};

function SettingToggle({ checked, disabled, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
        checked ? 'bg-brand-600' : 'bg-slate-300'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-2xs transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

function formatSettingTitle(key) {
  if (SETTING_META[key]?.title) return SETTING_META[key].title;
  return String(key || '')
    .split(/[._-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function stringifyMetadata(metadata) {
  if (!metadata) return '';
  if (typeof metadata === 'string') return metadata;
  try {
    return JSON.stringify(metadata);
  } catch {
    return '';
  }
}

export default function AdminSettingsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('platform');

  // Platform Settings
  const [settings, setSettings] = useState([]);
  const [draftValues, setDraftValues] = useState({});
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingKey, setSavingKey] = useState(null);
  const [savingAll, setSavingAll] = useState(false);

  // Audit Logs
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logActionFilter, setLogActionFilter] = useState('');
  const [logActorFilter, setLogActorFilter] = useState('');
  const [appliedLogFilters, setAppliedLogFilters] = useState({ action: '', actor_user_id: '' });
  const [logsPage, setLogsPage] = useState(1);

  const loadSettings = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setSettingsLoading(true);
      }

      try {
        const res = await api.get('/admin/settings');
        const raw = res.data?.data;
        const list = Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : [];
        setSettings(list);

        const initialDrafts = {};
        list.forEach((s) => {
          initialDrafts[s.setting_key] =
            s.value_type === 'boolean'
              ? String(s.setting_value) === 'true'
              : String(s.setting_value ?? '');
        });
        setDraftValues(initialDrafts);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load platform settings.'));
      } finally {
        setSettingsLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  const loadAuditLogs = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLogsLoading(true);
      }

      try {
        const params = {
          limit: LOGS_PAGE_SIZE,
          offset: (logsPage - 1) * LOGS_PAGE_SIZE,
        };
        if (appliedLogFilters.action) params.action = appliedLogFilters.action;
        if (appliedLogFilters.actor_user_id) {
          params.actor_user_id = Number(appliedLogFilters.actor_user_id);
        }

        const res = await api.get('/admin/audit-logs', { params });
        const raw = res.data?.data;
        setLogs(Array.isArray(raw) ? raw : Array.isArray(raw?.items) ? raw.items : []);
      } catch (err) {
        toast.error(extractApiError(err, 'Failed to load audit logs.'));
      } finally {
        setLogsLoading(false);
        setRefreshing(false);
      }
    },
    [logsPage, appliedLogFilters, toast]
  );

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    loadAuditLogs();
  }, [loadAuditLogs]);

  const isSettingModified = (setting) => {
    const draft = draftValues[setting.setting_key];
    if (setting.value_type === 'boolean') {
      return Boolean(draft) !== (String(setting.setting_value) === 'true');
    }
    return String(draft ?? '') !== String(setting.setting_value ?? '');
  };

  const buildValidatedPayload = (setting) => {
    const rawVal = draftValues[setting.setting_key];
    const type = setting.value_type;

    if (type === 'boolean') {
      return { setting_value: Boolean(rawVal), value_type: 'boolean' };
    }
    if (type === 'integer') {
      const str = String(rawVal ?? '').trim();
      if (!/^-?(0|[1-9]\d*)$/.test(str) || !Number.isSafeInteger(Number(str))) {
        throw new Error(`"${setting.setting_key}" must be a whole integer.`);
      }
      return { setting_value: Number(str), value_type: 'integer' };
    }
    if (type === 'json') {
      const str = String(rawVal ?? '').trim();
      try {
        JSON.parse(str);
      } catch {
        throw new Error(`"${setting.setting_key}" must contain valid JSON.`);
      }
      return { setting_value: str, value_type: 'json' };
    }

    return { setting_value: String(rawVal ?? ''), value_type: 'string' };
  };

  const handleSaveSetting = async (setting) => {
    let payload;
    try {
      payload = buildValidatedPayload(setting);
    } catch (validationErr) {
      toast.error(validationErr.message);
      return;
    }

    setSavingKey(setting.setting_key);
    try {
      const res = await api.patch(
        `/admin/settings/${encodeURIComponent(setting.setting_key)}`,
        payload
      );
      const updated = res.data?.data;
      if (updated) {
        setSettings((prev) =>
          prev.map((item) =>
            item.setting_key === setting.setting_key ? { ...item, ...updated } : item
          )
        );
      }
      toast.success(`Saved "${formatSettingTitle(setting.setting_key)}".`);
      await loadAuditLogs({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err, `Failed to update "${setting.setting_key}".`));
    } finally {
      setSavingKey(null);
    }
  };

  const modifiedSettings = settings.filter(isSettingModified);

  const handleSaveAllModified = async () => {
    if (modifiedSettings.length === 0) return;

    setSavingAll(true);
    try {
      for (const setting of modifiedSettings) {
        const payload = buildValidatedPayload(setting);
        await api.patch(`/admin/settings/${encodeURIComponent(setting.setting_key)}`, payload);
      }
      toast.success(`Saved ${modifiedSettings.length} setting(s).`);
      await Promise.all([loadSettings({ silent: true }), loadAuditLogs({ silent: true })]);
    } catch (err) {
      toast.error(
        err?.response
          ? extractApiError(err, 'Failed to save one or more settings.')
          : err.message || 'Failed to save settings.'
      );
    } finally {
      setSavingAll(false);
    }
  };

  const handleApplyLogFilters = (e) => {
    e.preventDefault();
    const cleanedActor = logActorFilter.trim();
    if (cleanedActor && (!/^\d+$/.test(cleanedActor) || Number(cleanedActor) < 1)) {
      toast.error('Actor User ID must be a positive integer.');
      return;
    }
    setLogsPage(1);
    setAppliedLogFilters({
      action: logActionFilter.trim(),
      actor_user_id: cleanedActor,
    });
  };

  const handleResetLogFilters = () => {
    setLogActionFilter('');
    setLogActorFilter('');
    setLogsPage(1);
    setAppliedLogFilters({ action: '', actor_user_id: '' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Logs"
        description="Configure platform policies, course approval rules, audit history, and account security."
        actions={
          <>
            {activeTab === 'platform' && modifiedSettings.length > 0 && (
              <Button size="sm" disabled={savingAll} onClick={handleSaveAllModified}>
                {savingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save All ({modifiedSettings.length})
              </Button>
            )}
            {activeTab !== 'security' && (
              <Button
                variant="secondary"
                size="sm"
                disabled={refreshing}
                onClick={() =>
                  activeTab === 'platform'
                    ? loadSettings({ silent: true })
                    : loadAuditLogs({ silent: true })
                }
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
              </Button>
            )}
          </>
        }
      />

      {/* Tabs */}
      <div className="flex w-fit flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-white p-1.5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PLATFORM CONFIGURATION */}
      {activeTab === 'platform' && (
        <section>
          {settingsLoading ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-5"
                >
                  <SkeletonLine className="h-4 w-1/2" />
                  <SkeletonLine className="h-9 w-full" />
                </div>
              ))}
            </div>
          ) : settings.length === 0 ? (
            <EmptyState
              icon={Sliders}
              title="No platform settings found"
              description="Platform configuration keys will appear here once initialized."
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {settings.map((setting) => {
                const modified = isSettingModified(setting);
                const isSaving = savingKey === setting.setting_key;
                const value = draftValues[setting.setting_key];
                const metaDescription =
                  SETTING_META[setting.setting_key]?.description || setting.description;

                return (
                  <div
                    key={setting.setting_key}
                    className={`flex flex-col justify-between gap-3.5 rounded-xl border bg-white p-5 transition-colors ${
                      modified ? 'border-brand-600/60 ring-1 ring-brand-600/15' : 'border-slate-200/80'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {formatSettingTitle(setting.setting_key)}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <Badge color="slate">{setting.value_type}</Badge>
                          {modified && <Badge color="yellow">Unsaved</Badge>}
                        </div>
                      </div>
                      <p className="font-mono text-[11px] text-slate-400">{setting.setting_key}</p>
                      {metaDescription && (
                        <p className="pt-0.5 text-xs leading-relaxed text-slate-500">
                          {metaDescription}
                        </p>
                      )}
                    </div>

                    <div>
                      {setting.value_type === 'boolean' ? (
                        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                          <span className="text-xs font-medium text-slate-700">
                            {value ? 'Enabled' : 'Disabled'}
                          </span>
                          <SettingToggle
                            checked={Boolean(value)}
                            disabled={isSaving || savingAll}
                            label={setting.setting_key}
                            onChange={(nextVal) =>
                              setDraftValues((prev) => ({
                                ...prev,
                                [setting.setting_key]: nextVal,
                              }))
                            }
                          />
                        </div>
                      ) : setting.value_type === 'integer' ? (
                        <input
                          type="number"
                          step="1"
                          value={value ?? ''}
                          onChange={(e) =>
                            setDraftValues((prev) => ({
                              ...prev,
                              [setting.setting_key]: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                        />
                      ) : setting.value_type === 'json' ? (
                        <textarea
                          rows={3}
                          value={value ?? ''}
                          onChange={(e) =>
                            setDraftValues((prev) => ({
                              ...prev,
                              [setting.setting_key]: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white p-2.5 font-mono text-xs outline-none focus:border-brand-600"
                        />
                      ) : (
                        <input
                          type="text"
                          value={value ?? ''}
                          onChange={(e) =>
                            setDraftValues((prev) => ({
                              ...prev,
                              [setting.setting_key]: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-600"
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-400">
                      <span className="tabular-nums">
                        Updated {formatDateTime(setting.updated_at)}
                      </span>
                      <Button
                        variant={modified ? 'primary' : 'secondary'}
                        size="sm"
                        disabled={!modified || isSaving || savingAll}
                        onClick={() => handleSaveSetting(setting)}
                      >
                        {isSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Save
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <section className="space-y-4">
          <form
            onSubmit={handleApplyLogFilters}
            className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white p-3.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={logActionFilter}
                onChange={(e) => setLogActionFilter(e.target.value)}
                placeholder="Exact action key (e.g. course.review.approve, user.role.update)"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pl-8 pr-3 text-xs outline-none focus:border-brand-600 focus:bg-white"
              />
            </div>
            <input
              type="number"
              min={1}
              value={logActorFilter}
              onChange={(e) => setLogActorFilter(e.target.value)}
              placeholder="Actor User ID"
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs outline-none focus:border-brand-600 focus:bg-white sm:w-36"
            />
            <Button type="submit" size="sm">
              Filter
            </Button>
            {(appliedLogFilters.action || appliedLogFilters.actor_user_id) && (
              <Button type="button" variant="secondary" size="sm" onClick={handleResetLogFilters}>
                Clear
              </Button>
            )}
          </form>

          {logsLoading ? (
            <TableSkeleton rows={6} cols={6} />
          ) : logs.length === 0 ? (
            <EmptyState
              icon={History}
              title="No audit logs found"
              description="No administrative records match your current filter."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">ID</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Entity</th>
                      <th className="px-4 py-3">Actor</th>
                      <th className="px-4 py-3">Metadata / IP</th>
                      <th className="px-5 py-3 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => {
                      const metaText = stringifyMetadata(log.metadata);
                      const actionStr = String(log.action || '');
                      const isCritical =
                        actionStr.includes('revoke') ||
                        actionStr.includes('delete') ||
                        actionStr.includes('suspend') ||
                        actionStr.includes('reject');

                      return (
                        <tr key={log.log_id} className="transition-colors hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-mono text-slate-500">#{log.log_id}</td>
                          <td className="px-4 py-3.5">
                            <Badge color={isCritical ? 'red' : 'blue'}>
                              {formatActionLabel(log.action)}
                            </Badge>
                            <p className="mt-0.5 font-mono text-[10px] text-slate-400">
                              {log.action}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-medium text-slate-800">
                              {log.entity_title ||
                                formatEntityLabel(log.entity_type || 'system', log.entity_id)}
                            </p>
                            {log.entity_title && (
                              <p className="text-[10px] text-slate-400">
                                {formatEntityLabel(log.entity_type || 'system', log.entity_id)}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-slate-700">
                            <p className="font-medium">
                              {log.actor_name ||
                                (log.actor_user_id ? `User #${log.actor_user_id}` : 'System')}
                            </p>
                            {log.actor_email && (
                              <p className="text-[10px] text-slate-400">{log.actor_email}</p>
                            )}
                          </td>
                          <td className="max-w-xs px-4 py-3.5 text-slate-500">
                            {metaText && (
                              <p className="truncate font-mono text-[11px] text-slate-700">
                                {metaText}
                              </p>
                            )}
                            {log.ip_address && (
                              <p className="font-mono text-[10px] text-slate-400">
                                {log.ip_address}
                              </p>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 text-right text-slate-500 tabular-nums">
                            {formatDateTime(log.created_at)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500 tabular-nums">
                <span>Showing {logs.length} entries</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={logsPage <= 1}
                    onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous page"
                    className="rounded-lg border border-slate-200 p-1.5 transition hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 font-medium text-slate-700">Page {logsPage}</span>
                  <button
                    type="button"
                    disabled={logs.length < LOGS_PAGE_SIZE}
                    onClick={() => setLogsPage((p) => p + 1)}
                    aria-label="Next page"
                    className="rounded-lg border border-slate-200 p-1.5 transition hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ACCOUNT SECURITY */}
      {activeTab === 'security' && (
        <div className="max-w-3xl">
          <PasswordSecurityCard />
        </div>
      )}
    </div>
  );
}