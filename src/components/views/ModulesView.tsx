import { AlertTriangle, ArrowUpCircle, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type {
  ConfirmDialogState,
  Language,
  ModuleConflict,
  RootBackendId,
  RootModule,
} from '../../types/arkan';
import { t } from '../../utils/i18n';

interface ModulesViewProps {
  language: Language;
  modules: RootModule[];
  conflicts: ModuleConflict[];
  activeBackend: RootBackendId;
  onToggle: (id: string) => void;
  onUpdate: (id: string) => void;
  onInstall: (mod: Omit<RootModule, 'installedAt' | 'latestVersion'>) => void;
  onRemove: (id: string, autoBackup: boolean) => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
}

export function ModulesView({
  language,
  modules,
  conflicts,
  activeBackend,
  onToggle,
  onUpdate,
  onInstall,
  onRemove,
  onConfirm,
}: ModulesViewProps) {
  const [showInstallForm, setShowInstallForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPath, setNewPath] = useState('/system/etc/hosts');
  const [newProp, setNewProp] = useState('');
  const [newZygisk, setNewZygisk] = useState(false);

  const handleInstall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const props: Record<string, string> = {};
    if (newProp.includes('=')) {
      const [k, v] = newProp.split('=');
      if (k.trim()) props[k.trim()] = (v ?? '').trim();
    }
    onInstall({
      id: newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + Date.now().toString().slice(-3),
      name: newName.trim(),
      version: '1.0.0',
      author: newAuthor.trim() || 'Local Developer',
      descriptionAr: 'وحدة محلية تمت إضافتها لاختبار التوافق واكتشاف التعارضات.',
      descriptionEn: 'Locally added module validated by ARKAN conflict detector.',
      enabled: true,
      sizeKb: 148,
      supportedBackends: ['magisk', 'kernelsu', 'kernelsu_next'],
      usesZygisk: newZygisk,
      modifiedPaths: newPath
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean),
      systemProps: props,
    });
    setNewName('');
    setNewAuthor('');
    setNewProp('');
    setShowInstallForm(false);
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {t(language, 'إدارة الوحدات وكاشف التعارضات', 'Module Manager & Conflict Detector')}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t(
              language,
              'فحص تلقائي لتصادم مسارات النظام والخصائص وتوافق الوحدات مع محرك الروت النشط.',
              'Automatically detects overlapping overlay paths, diverging props, and backend incompatibilities.'
            )}
          </p>
        </div>

        <button
          onClick={() => setShowInstallForm((o) => !o)}
          className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>{t(language, 'إضافة وحدة محلية', 'Install Module')}</span>
        </button>
      </div>

      {/* Live Install Form */}
      {showInstallForm && (
        <form onSubmit={handleInstall} className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="text-sm font-semibold text-white">
            {t(language, 'تثبيت بيان وحدة جديدة (لفحص التعارض الفوري)', 'Register Local Module Manifest')}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={t(language, 'اسم الوحدة', 'Module name')}
              className="rounded-lg border border-white/[0.1] bg-black/40 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
            />
            <input
              value={newAuthor}
              onChange={(e) => setNewAuthor(e.target.value)}
              placeholder={t(language, 'المطور', 'Author')}
              className="rounded-lg border border-white/[0.1] bg-black/40 px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
            />
            <input
              value={newPath}
              onChange={(e) => setNewPath(e.target.value)}
              placeholder="/system/etc/hosts"
              className="rounded-lg border border-white/[0.1] bg-black/40 px-3 py-2 font-mono-tabular text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
            />
            <input
              value={newProp}
              onChange={(e) => setNewProp(e.target.value)}
              placeholder="key=value (prop)"
              className="rounded-lg border border-white/[0.1] bg-black/40 px-3 py-2 font-mono-tabular text-xs text-white placeholder:text-zinc-500 focus:border-[var(--accent-border)] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newZygisk}
                onChange={(e) => setNewZygisk(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              <span>{t(language, 'تتطلب بيئة Zygisk', 'Requires Zygisk runtime')}</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInstallForm(false)}
                className="rounded-lg border border-white/[0.08] px-3.5 py-1.5 text-xs text-zinc-400 hover:text-white"
              >
                {t(language, 'إلغاء', 'Cancel')}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-white text-zinc-950 px-4 py-1.5 text-xs font-semibold hover:bg-zinc-200"
              >
                {t(language, 'تثبيت وفحص', 'Install & Scan')}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Conflict Analysis Section */}
      {conflicts.length > 0 && (
        <section className="glass-panel rounded-2xl p-5 border border-amber-500/30 space-y-3">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
            <h3 className="font-display text-sm font-bold">
              {t(
                language,
                `تم اكتشاف ${conflicts.length} تعارض/تحذير في الوحدات المفعّلة`,
                `${conflicts.length} conflict(s) detected in enabled modules`
              )}
            </h3>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {conflicts.map((conflict) => (
              <div
                key={conflict.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-zinc-200">
                    {language === 'ar' ? conflict.messageAr : conflict.messageEn}
                  </div>
                  <div className="mt-1 font-mono-tabular text-[11px] text-zinc-500">
                    {conflict.type.toUpperCase()} · {conflict.target} · {conflict.severity}
                  </div>
                </div>
                {conflict.moduleIds.length > 0 && (
                  <button
                    onClick={() => onToggle(conflict.moduleIds[conflict.moduleIds.length - 1])}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0"
                  >
                    {t(language, 'تعطيل الوحدة المتعارضة', 'Disable conflicting module')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modules Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modules.map((mod) => {
          const hasUpdate = mod.version !== mod.latestVersion;
          const compatible =
            activeBackend === 'none' || mod.supportedBackends.includes(activeBackend);
          const inConflict = conflicts.some((c) => c.moduleIds.includes(mod.id));

          return (
            <article key={mod.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-white truncate">
                      {mod.name}
                    </h3>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-500">
                      <span className="font-mono-tabular">v{mod.version}</span>
                      <span aria-hidden="true">·</span>
                      <span>{mod.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{mod.sizeKb} KB</span>
                      {mod.usesZygisk && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Zygisk</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <button
                    onClick={() => onToggle(mod.id)}
                    aria-label={mod.enabled ? 'Disable module' : 'Enable module'}
                    className={`relative h-6 w-11 rounded-full transition-colors shrink-0 ${
                      mod.enabled ? 'bg-[var(--accent)]' : 'bg-white/[0.12]'
                    }`}
                  >
                    <span
                      className={`block h-4.5 w-4.5 rounded-full bg-white transition-transform ${
                        mod.enabled
                          ? language === 'ar'
                            ? '-translate-x-5.5'
                            : 'translate-x-5.5'
                          : language === 'ar'
                            ? '-translate-x-1'
                            : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                  {language === 'ar' ? mod.descriptionAr : mod.descriptionEn}
                </p>

                <div className="mt-3 pt-3 border-t border-white/[0.06] space-y-1 text-[11px] text-zinc-500">
                  <div className="truncate font-mono-tabular">
                    {t(language, 'المسارات:', 'Paths:')} {mod.modifiedPaths.join(', ') || '—'}
                  </div>
                  {Object.keys(mod.systemProps).length > 0 && (
                    <div className="truncate font-mono-tabular">
                      {t(language, 'الخصائص:', 'Props:')}{' '}
                      {Object.entries(mod.systemProps)
                        .map(([k, v]) => `${k}=${v}`)
                        .join(', ')}
                    </div>
                  )}
                  {(inConflict || !compatible) && (
                    <div className="text-amber-400 font-medium pt-1">
                      {!compatible
                        ? t(language, `غير متوافق مع ${activeBackend}`, `Incompatible with ${activeBackend}`)
                        : t(language, 'يشارك مساراً أو خاصية مع وحدة أخرى', 'Overlaps with another enabled module')}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  {hasUpdate && (
                    <button
                      onClick={() => onUpdate(mod.id)}
                      className="flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                    >
                      <ArrowUpCircle className="h-3.5 w-3.5" />
                      <span>
                        {t(language, `تحديث إلى ${mod.latestVersion}`, `Update to ${mod.latestVersion}`)}
                      </span>
                    </button>
                  )}
                </div>

                <button
                  onClick={() =>
                    onConfirm({
                      open: true,
                      title: t(language, `حذف الوحدة ${mod.name}`, `Remove ${mod.name}`),
                      description: t(
                        language,
                        'سيتم إلغاء تركيب ملفات الوحدة وإزالتها من القائمة. يُنصح بأخذ نسخة احتياطية قبل الحذف.',
                        'The module overlays will be removed from the active configuration.'
                      ),
                      confirmLabel: t(language, 'حذف الوحدة', 'Remove Module'),
                      risk: 'medium',
                      onConfirm: (autoBackup) => onRemove(mod.id, autoBackup),
                    })
                  }
                  className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] px-3 py-1.5 text-[11px] text-zinc-400 hover:border-red-500/30 hover:text-red-400 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t(language, 'إزالة', 'Remove')}</span>
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
