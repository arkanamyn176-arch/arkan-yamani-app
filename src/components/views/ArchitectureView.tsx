import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { useState } from 'react';
import { KOTLIN_BLUEPRINTS } from '../../data/kotlinBlueprints';
import type { Language } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface ArchitectureViewProps {
  language: Language;
}

export function ArchitectureView({ language }: ArchitectureViewProps) {
  const [selectedId, setSelectedId] = useState(KOTLIN_BLUEPRINTS[0].id);
  const [copied, setCopied] = useState(false);

  const active =
    KOTLIN_BLUEPRINTS.find((item) => item.id === selectedId) ?? KOTLIN_BLUEPRINTS[0];

  const handleCopy = () => {
    navigator.clipboard?.writeText(active.code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([active.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = active.title;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div>
        <h2 className="font-display text-xl font-bold text-white">
          {t(language, 'المعمارية الأصلية (Kotlin / Jetpack Compose / ARM64)', 'Native Android Blueprint (Kotlin / Compose / ARM64)')}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          {t(
            language,
            'ملفات المصدر الهندسية القابلة للنسخ والتنزيل لبناء تطبيق Android الأصلي بـ Modular Architecture و Room و Hilt واختبارات JUnit.',
            'Ready-to-export modular Kotlin & Jetpack Compose source files implementing RootEngine, backend adapters, Room DB, and JUnit tests.'
          )}
        </p>
      </div>

      {/* Modular Layers Summary */}
      <div className="glass-panel rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
        {[
          [':core:root', t(language, 'محرك الروت المستقل عن الواجهة + عقد RootAdapter', 'UI-independent RootEngine & RootAdapter contract')],
          [':feature:adapters', t(language, 'محوّلات Magisk و KernelSU و KernelSU Next', 'Isolated Magisk, KernelSU & KernelSU Next adapters')],
          [':core:database', t(language, 'قاعدة بيانات Room المحلية لسجلات التدقيق والنسخ', 'Offline Room SQLite audit log & snapshot DB')],
          [':feature:modules', t(language, 'كاشف تعارض المسارات والخصائص + اختبارات JUnit', 'Conflict detector engine + JUnit test suite')],
        ].map(([mod, desc]) => (
          <div key={mod} className="space-y-1">
            <div className="font-mono-tabular font-semibold text-white">{mod}</div>
            <div className="text-zinc-400 leading-relaxed">{desc}</div>
          </div>
        ))}
      </div>

      {/* Code Browser */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-4 glass-panel rounded-2xl p-3 space-y-1">
          {KOTLIN_BLUEPRINTS.map((art) => {
            const isSelected = art.id === active.id;
            return (
              <button
                key={art.id}
                onClick={() => setSelectedId(art.id)}
                className={`w-full text-start rounded-xl px-3.5 py-3 transition-colors border ${
                  isSelected
                    ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-white'
                    : 'border-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                }`}
              >
                <div className="flex items-center gap-2 font-mono-tabular text-xs font-semibold truncate">
                  <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{art.title}</span>
                </div>
                <div className="mt-1 text-[11px] text-zinc-500 line-clamp-1">
                  {language === 'ar' ? art.descriptionAr : art.descriptionEn}
                </div>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-mono-tabular text-xs font-semibold text-white truncate" dir="ltr">
                {active.path}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-400">
                {language === 'ar' ? active.descriptionAr : active.descriptionEn}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/[0.08] whitespace-nowrap"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? t(language, 'تم النسخ', 'Copied') : t(language, 'نسخ', 'Copy')}</span>
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t(language, 'تنزيل', 'Download')}</span>
              </button>
            </div>
          </div>

          <pre
            dir="ltr"
            className="flex-1 overflow-auto bg-[#050507] p-5 font-mono-tabular text-xs leading-relaxed text-zinc-200 max-h-[540px]"
          >
            {active.code}
          </pre>
        </div>
      </div>
    </div>
  );
}
