import { Bot, Download, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ConfirmDialogState, Language, LogEntry } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface LogsViewProps {
  language: Language;
  logs: LogEntry[];
  onClear: () => void;
  onAnalyzeWithAI: () => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
}

export function LogsView({
  language,
  logs,
  onClear,
  onAnalyzeWithAI,
  onConfirm,
}: LogsViewProps) {
  const [level, setLevel] = useState<'ALL' | LogEntry['level']>('ALL');
  const [source, setSource] = useState<'all' | LogEntry['source']>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      if (level !== 'ALL' && entry.level !== level) return false;
      if (source !== 'all' && entry.source !== source) return false;
      if (!q) return true;
      return (
        entry.message.toLowerCase().includes(q) ||
        (entry.detail?.toLowerCase().includes(q) ?? false) ||
        entry.source.toLowerCase().includes(q)
      );
    });
  }, [level, logs, search, source]);

  const exportLogs = () => {
    const text = filtered
      .map((l) => `${l.timestamp} [${l.level}] [${l.source}] ${l.message}${l.detail ? ` | ${l.detail}` : ''}`)
      .join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arkan-root-logs-${new Date().toISOString().slice(0, 10)}.log`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {t(language, 'مركز السجلات والتدقيق', 'Log & Audit Center')}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t(
              language,
              'سجل كامل لعمليات الروت والنواة والوحدات والتطبيقات مع التصفية والتصدير والتحليل بالذكاء الاصطناعي.',
              'Full audit trail for su, kernel, modules, and system actions with filtering and export.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onAnalyzeWithAI}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>{t(language, 'تحليل السجلات بالذكاء', 'Analyze with AI')}</span>
          </button>
          <button
            onClick={exportLogs}
            className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs text-zinc-200 hover:bg-white/[0.08] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t(language, 'تصدير .log', 'Export .log')}</span>
          </button>
          <button
            onClick={() =>
              onConfirm({
                open: true,
                title: t(language, 'مسح سجل التدقيق', 'Clear Audit Logs'),
                description: t(
                  language,
                  'سيتم حذف السجلات المعروضة من قاعدة البيانات المحلية.',
                  'Removes stored log entries from the local database.'
                ),
                confirmLabel: t(language, 'مسح السجل', 'Clear'),
                risk: 'medium',
                requireBackupOption: false,
                onConfirm: onClear,
              })
            }
            className="p-2 rounded-lg border border-white/[0.08] text-zinc-400 hover:text-red-400"
            title={t(language, 'مسح السجلات', 'Clear logs')}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-0.5 p-1 rounded-lg bg-white/[0.03] border border-white/[0.07]">
            {(['ALL', 'AUDIT', 'INFO', 'WARN', 'ERROR'] as const).map((lv) => (
              <button
                key={lv}
                onClick={() => setLevel(lv)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono-tabular font-medium transition-colors whitespace-nowrap ${
                  level === lv ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {lv}
              </button>
            ))}
          </div>

          <select
            value={source}
            onChange={(e) => setSource(e.target.value as 'all' | LogEntry['source'])}
            className="rounded-lg border border-white/[0.08] bg-[#111117] px-3 py-1.5 text-xs text-zinc-300"
          >
            <option value="all">{t(language, 'كل المصادر', 'All sources')}</option>
            <option value="su">su</option>
            <option value="daemon">daemon</option>
            <option value="modules">modules</option>
            <option value="kernel">kernel</option>
            <option value="system">system</option>
            <option value="arkan">arkan</option>
          </select>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-3.5 w-3.5 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(language, 'بحث داخل السجلات...', 'Filter logs...')}
            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] py-2 ps-9 pe-3 text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
          />
        </div>
      </div>

      {/* Log Stream */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] text-zinc-500">
                <th className="py-3 px-4 text-start font-medium">{t(language, 'الوقت', 'Timestamp')}</th>
                <th className="py-3 px-3 text-start font-medium">{t(language, 'المستوى', 'Level')}</th>
                <th className="py-3 px-3 text-start font-medium">{t(language, 'المصدر', 'Source')}</th>
                <th className="py-3 px-4 text-start font-medium">{t(language, 'التفاصيل', 'Message')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-zinc-500">
                    {t(language, 'لا توجد سجلات مطابقة.', 'No matching log entries.')}
                  </td>
                </tr>
              ) : (
                filtered.map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-mono-tabular text-[11px] text-zinc-500 whitespace-nowrap align-top">
                      {entry.timestamp}
                    </td>
                    <td className="py-3 px-3 font-mono-tabular font-semibold whitespace-nowrap align-top">
                      <span
                        className={
                          entry.level === 'ERROR'
                            ? 'text-red-400'
                            : entry.level === 'WARN'
                              ? 'text-amber-400'
                              : entry.level === 'AUDIT'
                                ? 'text-zinc-200'
                                : 'text-zinc-500'
                        }
                      >
                        {entry.level}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-zinc-400 whitespace-nowrap align-top">
                      {entry.source}
                    </td>
                    <td className="py-3 px-4 align-top">
                      <div className="text-zinc-200">{entry.message}</div>
                      {entry.detail && (
                        <div className="mt-0.5 text-[11px] text-zinc-500 font-mono-tabular">
                          {entry.detail}
                        </div>
                      )}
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
