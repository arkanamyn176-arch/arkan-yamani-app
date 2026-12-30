import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Language, PermissionPolicy, RootAppPermission } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface PermissionsViewProps {
  language: Language;
  permissions: RootAppPermission[];
  onChangePolicy: (pkg: string, policy: PermissionPolicy) => void;
  onUpdateMeta: (
    pkg: string,
    patch: Partial<Pick<RootAppPermission, 'mountNamespace' | 'loggingEnabled' | 'notifyOnAccess'>>
  ) => void;
}

export function PermissionsView({
  language,
  permissions,
  onChangePolicy,
  onUpdateMeta,
}: PermissionsViewProps) {
  const [filter, setFilter] = useState<'all' | PermissionPolicy>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return permissions.filter((item) => {
      if (filter !== 'all' && item.policy !== filter) return false;
      if (!q) return true;
      return (
        item.appName.toLowerCase().includes(q) ||
        item.packageName.toLowerCase().includes(q)
      );
    });
  }, [filter, permissions, search]);

  const counts = {
    all: permissions.length,
    grant: permissions.filter((p) => p.policy === 'grant').length,
    prompt: permissions.filter((p) => p.policy === 'prompt').length,
    deny: permissions.filter((p) => p.policy === 'deny').length,
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div>
        <h2 className="font-display text-xl font-bold text-white">
          {t(language, 'إدارة صلاحيات Superuser', 'Superuser Permission Manager')}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          {t(
            language,
            'التحكم الدقيق بسياسات منح الروت ونطاق التركيب (Mount Namespace) وسجل كل تطبيق.',
            'Control per-app root policies, mount namespace isolation, and access auditing.'
          )}
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.07]">
          {([
            ['all', t(language, 'الكل', 'All'), counts.all],
            ['grant', t(language, 'مسموح', 'Granted'), counts.grant],
            ['prompt', t(language, 'استئذان', 'Prompt'), counts.prompt],
            ['deny', t(language, 'محظور', 'Denied'), counts.deny],
          ] as const).map(([id, label, count]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === id
                  ? 'bg-white/[0.1] text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {label} <span className="font-mono-tabular opacity-60">{count}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(language, 'ابحث عن تطبيق أو حزمة...', 'Search app or package...')}
            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] py-2 ps-9 pe-3 text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
          />
        </div>
      </div>

      {/* Permissions Data Grid */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] font-medium text-zinc-500">
                <th className="py-3 px-4 text-start font-medium">{t(language, 'التطبيق', 'Application')}</th>
                <th className="py-3 px-3 text-start font-medium">UID</th>
                <th className="py-3 px-3 text-start font-medium">{t(language, 'السياسة', 'Policy')}</th>
                <th className="py-3 px-3 text-start font-medium">{t(language, 'نطاق العزل', 'Namespace')}</th>
                <th className="py-3 px-3 text-start font-medium">{t(language, 'الطلبات', 'Grants')}</th>
                <th className="py-3 px-4 text-start font-medium">{t(language, 'التسجيل والإشعار', 'Audit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-zinc-500">
                    {t(language, 'لا توجد تطبيقات مطابقة للبحث.', 'No matching applications found.')}
                  </td>
                </tr>
              ) : (
                filtered.map((app) => (
                  <tr key={app.packageName} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="text-[13.5px] font-medium text-zinc-100">{app.appName}</div>
                      <div className="font-mono-tabular text-[11px] text-zinc-500">{app.packageName}</div>
                    </td>
                    <td className="py-3.5 px-3 font-mono-tabular text-xs text-zinc-400">
                      {app.uid}
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-black/40 border border-white/[0.07]">
                        {(['grant', 'prompt', 'deny'] as PermissionPolicy[]).map((pol) => (
                          <button
                            key={pol}
                            onClick={() => onChangePolicy(app.packageName, pol)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                              app.policy === pol
                                ? pol === 'grant'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : pol === 'deny'
                                    ? 'bg-red-500/20 text-red-300'
                                    : 'bg-amber-500/20 text-amber-300'
                                : 'text-zinc-500 hover:text-zinc-300'
                            }`}
                          >
                            {pol === 'grant'
                              ? t(language, 'سماح', 'Grant')
                              : pol === 'prompt'
                                ? t(language, 'سؤال', 'Prompt')
                                : t(language, 'حظر', 'Deny')}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <select
                        value={app.mountNamespace}
                        onChange={(e) =>
                          onUpdateMeta(app.packageName, {
                            mountNamespace: e.target.value as RootAppPermission['mountNamespace'],
                          })
                        }
                        className="rounded-lg border border-white/[0.08] bg-[#111117] px-2.5 py-1 text-xs text-zinc-300 focus:border-[var(--accent-border)] focus:outline-none"
                      >
                        <option value="isolated">isolated</option>
                        <option value="inherited">inherited</option>
                        <option value="global">global</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-3 font-mono-tabular text-xs text-zinc-300">
                      {app.grantCount}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 text-xs text-zinc-400">
                        <label className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={app.loggingEnabled}
                            onChange={(e) =>
                              onUpdateMeta(app.packageName, { loggingEnabled: e.target.checked })
                            }
                            className="accent-[var(--accent)]"
                          />
                          <span>{t(language, 'سجل', 'Log')}</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={app.notifyOnAccess}
                            onChange={(e) =>
                              onUpdateMeta(app.packageName, { notifyOnAccess: e.target.checked })
                            }
                            className="accent-[var(--accent)]"
                          />
                          <span>{t(language, 'تنبيه', 'Notify')}</span>
                        </label>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
