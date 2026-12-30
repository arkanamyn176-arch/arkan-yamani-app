import { Eraser, Search, Snowflake, Square } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import type { Language, ManagedApp } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface AppsViewProps {
  language: Language;
  apps: ManagedApp[];
  onAction: (
    pkg: string,
    action: 'stop' | 'freeze' | 'unfreeze' | 'clear_cache' | 'toggle_enable'
  ) => void;
}

export function AppsView({ language, apps, onAction }: AppsViewProps) {
  const [filter, setFilter] = useState<'all' | 'user' | 'system' | 'running' | 'frozen'>('all');
  const [search, setSearch] = useState('');
  const [expandedPkg, setExpandedPkg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => {
      if (filter === 'user' && a.isSystem) return false;
      if (filter === 'system' && !a.isSystem) return false;
      if (filter === 'running' && !a.running) return false;
      if (filter === 'frozen' && !a.frozen) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || a.packageName.toLowerCase().includes(q);
    });
  }, [apps, filter, search]);

  return (
    <div className="space-y-6 animate-view-in">
      <div>
        <h2 className="font-display text-xl font-bold text-white">
          {t(language, 'إدارة التطبيقات والحزم والخدمات', 'App, Package & Service Manager')}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          {t(
            language,
            'مراقبة استهلاك الذاكرة والخدمات النشطة مع إمكانية الإيقاف والتجميد وتنظيف الذاكرة المؤقتة.',
            'Inspect memory usage and active services with stop, freeze/unfreeze, and cache cleanup.'
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.07]">
          {([
            ['all', t(language, 'الكل', 'All')],
            ['user', t(language, 'المستخدم', 'User')],
            ['system', t(language, 'النظام', 'System')],
            ['running', t(language, 'نشط', 'Running')],
            ['frozen', t(language, 'مجمّد', 'Frozen')],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === id ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(language, 'بحث باسم التطبيق أو الحزمة...', 'Search package name...')}
            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] py-2 ps-9 pe-3 text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
          />
        </div>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] text-zinc-500">
                <th className="py-3 px-4 text-start font-medium">{t(language, 'التطبيق', 'App')}</th>
                <th className="py-3 px-3 text-start font-medium">{t(language, 'الحالة', 'State')}</th>
                <th className="py-3 px-3 text-end font-medium">RAM</th>
                <th className="py-3 px-3 text-end font-medium">Cache</th>
                <th className="py-3 px-3 text-end font-medium">{t(language, 'الخدمات', 'Services')}</th>
                <th className="py-3 px-4 text-end font-medium">{t(language, 'إجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filtered.map((app) => {
                const expanded = expandedPkg === app.packageName;
                return (
                  <Fragment key={app.packageName}>
                    <tr
                      onClick={() => setExpandedPkg(expanded ? null : app.packageName)}
                      className="cursor-pointer hover:bg-white/[0.025] transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="text-[13.5px] font-medium text-zinc-100">{app.name}</div>
                        <div className="font-mono-tabular text-[11px] text-zinc-500">
                          {app.packageName} · v{app.version}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            app.frozen
                              ? 'text-blue-400'
                              : app.running
                                ? 'text-emerald-400'
                                : 'text-zinc-500'
                          }
                        >
                          {app.frozen
                            ? t(language, 'مجمّد', 'Frozen')
                            : app.running
                              ? t(language, 'قيد التشغيل', 'Running')
                              : t(language, 'خامل', 'Idle')}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-end font-mono-tabular text-xs text-zinc-300 whitespace-nowrap">
                        {app.memoryMb} MB
                      </td>
                      <td className="py-3 px-3 text-end font-mono-tabular text-xs text-zinc-400 whitespace-nowrap">
                        {app.cacheMb.toFixed(1)} MB
                      </td>
                      <td className="py-3 px-3 text-end font-mono-tabular text-xs text-zinc-400">
                        {app.services.length}
                      </td>
                      <td
                        className="py-3 px-4"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          {app.running && (
                            <button
                              onClick={() => onAction(app.packageName, 'stop')}
                              title={t(language, 'إيقاف إجباري', 'Force stop')}
                              className="p-1.5 rounded-lg border border-white/[0.08] text-zinc-400 hover:text-red-400 hover:border-red-500/30 transition-colors"
                            >
                              <Square className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() =>
                              onAction(app.packageName, app.frozen ? 'unfreeze' : 'freeze')
                            }
                            title={
                              app.frozen
                                ? t(language, 'إلغاء التجميد', 'Unfreeze')
                                : t(language, 'تجميد', 'Freeze')
                            }
                            className={`p-1.5 rounded-lg border transition-colors ${
                              app.frozen
                                ? 'border-blue-500/30 bg-blue-500/10 text-blue-300'
                                : 'border-white/[0.08] text-zinc-400 hover:text-blue-300'
                            }`}
                          >
                            <Snowflake className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onAction(app.packageName, 'clear_cache')}
                            disabled={app.cacheMb === 0}
                            title={t(language, 'مسح الكاش', 'Clear cache')}
                            className="p-1.5 rounded-lg border border-white/[0.08] text-zinc-400 hover:text-white disabled:opacity-30 transition-colors"
                          >
                            <Eraser className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expanded && (
                      <tr key={`${app.packageName}-exp`} className="bg-black/30">
                        <td colSpan={6} className="px-6 py-3 text-xs text-zinc-400">
                          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                            <span>
                              UID: <strong className="font-mono-tabular text-zinc-200">{app.uid}</strong>
                            </span>
                            <span>
                              {t(language, 'النوع:', 'Type:')}{' '}
                              <strong className="text-zinc-200">
                                {app.isSystem ? t(language, 'نظام', 'System') : t(language, 'مستخدم', 'User')}
                              </strong>
                            </span>
                            <span>
                              {t(language, 'الصلاحيات:', 'Permissions:')}{' '}
                              <strong className="font-mono-tabular text-zinc-200">{app.permissionsCount}</strong>
                            </span>
                            <span className="font-mono-tabular">
                              {t(language, 'الخدمات:', 'Services:')} {app.services.join(', ')}
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
