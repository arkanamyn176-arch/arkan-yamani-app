import { Download, HardDriveDownload, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { BackupSnapshot, ConfirmDialogState, Language } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface BackupViewProps {
  language: Language;
  backups: BackupSnapshot[];
  onCreate: (name: string, note: string) => void;
  onRestore: (id: string) => void;
  onDelete: (id: string) => void;
  onImport: (snapshot: BackupSnapshot) => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

export function BackupView({
  language,
  backups,
  onCreate,
  onRestore,
  onDelete,
  onImport,
  onConfirm,
  onNotify,
}: BackupViewProps) {
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const label = name.trim() || `ARKAN Snapshot ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`;
    onCreate(label, note.trim() || t(language, 'نسخة احتياطية يدوية كاملة', 'Manual full configuration snapshot'));
    setName('');
    setNote('');
  };

  const handleExport = (snap: BackupSnapshot) => {
    const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arkan-backup-${snap.checksum}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as BackupSnapshot;
        if (!parsed.id || !parsed.data || !parsed.checksum) {
          throw new Error('Invalid format');
        }
        onImport(parsed);
      } catch {
        onNotify(
          t(language, 'ملف النسخة الاحتياطية غير صالح.', 'Invalid backup JSON file.'),
          'err'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {t(language, 'النسخ الاحتياطي ونقاط الاستعادة', 'Backup & Restore Center')}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t(
              language,
              'حفظ واستعادة الإعدادات والصلاحيات والوحدات والتعديلات محلياً مع تصدير واستيراد JSON.',
              'Create, verify, export, import, and restore full local snapshots of settings, modules, and tweaks.'
            )}
          </p>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{t(language, 'استيراد ملف JSON', 'Import JSON')}</span>
          </button>
        </div>
      </div>

      {/* Create New Snapshot Form */}
      <form onSubmit={handleCreate} className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row items-stretch md:items-end gap-3">
        <label className="flex-1 space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-400">
            {t(language, 'اسم نقطة الاستعادة', 'Snapshot Name')}
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t(language, 'مثال: قبل تحديث الوحدات', 'e.g. Before updating modules')}
            className="w-full rounded-lg border border-white/[0.1] bg-black/40 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
          />
        </label>
        <label className="flex-1 space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-400">
            {t(language, 'ملاحظة', 'Note')}
          </span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t(language, 'وصف مختصر للحالة الحالية', 'Short note about current state')}
            className="w-full rounded-lg border border-white/[0.1] bg-black/40 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
          />
        </label>
        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 h-[34px]"
        >
          <Plus className="h-4 w-4" />
          <span>{t(language, 'إنشاء نسخة الآن', 'Create Snapshot')}</span>
        </button>
      </form>

      {/* Snapshots Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="divide-y divide-white/[0.06]">
          {backups.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-500">
              <HardDriveDownload className="h-6 w-6 mx-auto mb-2 text-zinc-600" />
              {t(language, 'لا توجد نسخ احتياطية محفوظة بعد.', 'No backup snapshots saved yet.')}
            </div>
          ) : (
            backups.map((snap) => (
              <div
                key={snap.id}
                className="p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-white">{snap.name}</span>
                    <span className="text-[11px] text-zinc-500 font-mono-tabular">
                      #{snap.checksum}
                    </span>
                    {snap.autoCreated && (
                      <span className="text-[11px] text-zinc-500">
                        · {t(language, 'تلقائية', 'Auto')}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-zinc-400">{snap.note}</div>
                  <div className="mt-1.5 font-mono-tabular text-[11px] text-zinc-500">
                    {snap.createdAt.slice(0, 19).replace('T', ' ')} · {snap.sizeKb} KB · {snap.data.activeBackend} · {snap.data.modules.filter((m) => m.enabled).length} modules
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() =>
                      onConfirm({
                        open: true,
                        title: t(language, 'استعادة نقطة الحفظ', 'Restore Snapshot'),
                        description: t(
                          language,
                          `سيتم استعادة "${snap.name}" واستبدال إعدادات الروت والوحدات والتعديلات الحالية.`,
                          `Restore "${snap.name}" and overwrite current root engine, modules, and tweak state.`
                        ),
                        confirmLabel: t(language, 'تأكيد الاستعادة', 'Restore Now'),
                        risk: 'medium',
                        requireBackupOption: false,
                        onConfirm: () => onRestore(snap.id),
                      })
                    }
                    className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/[0.09] transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{t(language, 'استعادة', 'Restore')}</span>
                  </button>
                  <button
                    onClick={() => handleExport(snap)}
                    title={t(language, 'تصدير JSON', 'Export JSON')}
                    className="p-2 rounded-lg border border-white/[0.08] text-zinc-400 hover:text-white transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => onDelete(snap.id)}
                    title={t(language, 'حذف', 'Delete')}
                    className="p-2 rounded-lg border border-white/[0.08] text-zinc-400 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
