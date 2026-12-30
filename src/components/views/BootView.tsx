import { Plus, Power } from 'lucide-react';
import { useState } from 'react';
import type { BootServiceItem, Language } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface BootViewProps {
  language: Language;
  services: BootServiceItem[];
  onToggle: (id: string) => void;
  onAdd: (service: Omit<BootServiceItem, 'id' | 'lastStatus' | 'lastDurationMs'>) => void;
}

export function BootView({ language, services, onToggle, onAdd }: BootViewProps) {
  const [selectedId, setSelectedId] = useState<string>(services[0]?.id ?? '');
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [stage, setStage] = useState<BootServiceItem['stage']>('late_start');
  const [script, setScript] = useState('#!/system/bin/sh\nlog -t ARKAN_BOOT "Custom task executed"\n');

  const selected = services.find((s) => s.id === selectedId) ?? services[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const file = name.trim().endsWith('.sh') ? name.trim() : `${name.trim()}.sh`;
    onAdd({
      name: file,
      stage,
      path: `/data/adb/${stage === 'post-fs-data' ? 'post-fs-data.d' : 'service.d'}/${file}`,
      priority: 50,
      enabled: true,
      descriptionAr: 'مهمة بدء تشغيل مخصصة أضيفت يدوياً.',
      descriptionEn: 'Custom startup script registered locally.',
      scriptContent: script,
    });
    setName('');
    setAdding(false);
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {t(language, 'إدارة مهام وخدمات بدء التشغيل', 'Boot Stage & Startup Manager')}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t(
              language,
              'التحكم في سكربتات الإقلاع عبر مراحل post-fs-data و late_start و boot-completed.',
              'Manage init scripts across post-fs-data, late_start service, and boot-completed stages.'
            )}
          </p>
        </div>

        <button
          onClick={() => setAdding((o) => !o)}
          className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>{t(language, 'إضافة مهمة إقلاع', 'Add Boot Script')}</span>
        </button>
      </div>

      {adding && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="95-custom-task.sh"
              className="rounded-lg border border-white/[0.1] bg-black/40 px-3 py-2 font-mono-tabular text-xs text-white"
            />
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as BootServiceItem['stage'])}
              className="rounded-lg border border-white/[0.1] bg-[#111117] px-3 py-2 text-xs text-white"
            >
              <option value="post-fs-data">post-fs-data</option>
              <option value="late_start">late_start</option>
              <option value="boot-completed">boot-completed</option>
            </select>
          </div>
          <textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            dir="ltr"
            rows={4}
            className="w-full rounded-lg border border-white/[0.1] bg-[#060609] p-3 font-mono-tabular text-xs text-zinc-200"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-3.5 py-1.5 text-xs text-zinc-400 hover:text-white"
            >
              {t(language, 'إلغاء', 'Cancel')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-white text-zinc-950 px-4 py-1.5 text-xs font-semibold"
            >
              {t(language, 'حفظ المهمة', 'Save Script')}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-6 space-y-3">
          {services.map((svc) => (
            <div
              key={svc.id}
              onClick={() => setSelectedId(svc.id)}
              className={`cursor-pointer rounded-2xl p-4 border transition-colors ${
                selected?.id === svc.id
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                  : 'glass-panel border-white/[0.07] hover:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Power className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                    <span className="font-mono-tabular text-sm font-semibold text-white truncate">
                      {svc.name}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-zinc-500 font-mono-tabular">
                    {svc.stage} · P{svc.priority} · {svc.lastDurationMs} ms
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggle(svc.id);
                  }}
                  className={`relative h-6 w-11 rounded-full transition-colors shrink-0 ${
                    svc.enabled ? 'bg-[var(--accent)]' : 'bg-white/[0.12]'
                  }`}
                >
                  <span
                    className={`block h-4.5 w-4.5 rounded-full bg-white transition-transform ${
                      svc.enabled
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
              <p className="mt-2.5 text-xs text-zinc-400">
                {language === 'ar' ? svc.descriptionAr : svc.descriptionEn}
              </p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-6 glass-panel rounded-2xl p-5 flex flex-col">
          {selected && (
            <>
              <div className="text-sm font-semibold text-white font-mono-tabular truncate">
                {selected.path}
              </div>
              <div className="mt-1 text-[11px] text-zinc-500">
                {t(language, 'آخر حالة:', 'Last status:')}{' '}
                <span
                  className={
                    selected.lastStatus === 'ok'
                      ? 'text-emerald-400'
                      : selected.lastStatus === 'warning'
                        ? 'text-amber-400'
                        : 'text-zinc-400'
                  }
                >
                  {selected.lastStatus.toUpperCase()}
                </span>
              </div>
              <pre
                dir="ltr"
                className="mt-4 flex-1 rounded-xl border border-white/[0.07] bg-[#060609] p-4 font-mono-tabular text-xs leading-relaxed text-zinc-200 overflow-x-auto"
              >
                {selected.scriptContent}
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
