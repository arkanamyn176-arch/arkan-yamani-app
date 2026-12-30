import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import type { ConfirmDialogState, Language, SystemTweak, TweakCategory } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface TweaksViewProps {
  language: Language;
  tweaks: SystemTweak[];
  onApply: (tweakId: string, value: string, autoBackup: boolean) => void;
  onReset: (tweakId: string) => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
}

export function TweaksView({
  language,
  tweaks,
  onApply,
  onReset,
  onConfirm,
}: TweaksViewProps) {
  const [cat, setCat] = useState<'all' | TweakCategory>('all');
  const filtered = cat === 'all' ? tweaks : tweaks.filter((tw) => tw.category === cat);

  const handleSelect = (tweak: SystemTweak, value: string) => {
    if (value === tweak.currentValue) return;
    if (tweak.risk === 'low') {
      onApply(tweak.id, value, true);
      return;
    }
    onConfirm({
      open: true,
      title: language === 'ar' ? tweak.titleAr : tweak.titleEn,
      description: t(
        language,
        `تعديل ${tweak.target} من "${tweak.currentValue}" إلى "${value}". التأثير: ${tweak.impactAr}`,
        `Change ${tweak.target} from "${tweak.currentValue}" to "${value}". Impact: ${tweak.impactEn}`
      ),
      confirmLabel: t(language, 'تطبيق التعديل', 'Apply Tweak'),
      risk: tweak.risk,
      onConfirm: (autoBackup) => onApply(tweak.id, value, autoBackup),
    });
  };

  return (
    <div className="space-y-6 animate-view-in">
      <div>
        <h2 className="font-display text-xl font-bold text-white">
          {t(language, 'تحسينات وإعدادات النظام', 'System Tweaks & Tuning')}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          {t(
            language,
            'كل تعديل يعرض المسار الدقيق والتأثير ومستوى الخطورة مع نسخ احتياطي وتراجع فوري.',
            'Every tweak exposes its exact target, impact, and risk rating with automatic backup and rollback.'
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white/[0.03] border border-white/[0.07] w-fit">
        {([
          ['all', t(language, 'الكل', 'All')],
          ['cpu', t(language, 'المعالج', 'CPU')],
          ['memory', t(language, 'الذاكرة', 'Memory')],
          ['graphics', t(language, 'الرسوميات', 'Graphics')],
          ['network', t(language, 'الشبكة', 'Network')],
          ['battery', t(language, 'البطارية', 'Battery')],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setCat(id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              cat === id ? 'bg-white/[0.1] text-white' : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((tweak) => {
          const isModified = tweak.currentValue !== tweak.defaultValue;
          return (
            <article key={tweak.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SlidersHorizontal className="h-4 w-4 text-zinc-400 shrink-0" />
                    <h3 className="font-display text-[15px] font-bold text-white truncate">
                      {language === 'ar' ? tweak.titleAr : tweak.titleEn}
                    </h3>
                  </div>
                  <span
                    className={`text-[11px] font-medium whitespace-nowrap shrink-0 ${
                      tweak.risk === 'high'
                        ? 'text-red-400'
                        : tweak.risk === 'medium'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {tweak.risk === 'high'
                      ? t(language, 'مرتفع الخطورة', 'High risk')
                      : tweak.risk === 'medium'
                        ? t(language, 'متوسط', 'Medium')
                        : t(language, 'منخفض', 'Low')}
                  </span>
                </div>

                <div className="mt-2 font-mono-tabular text-[11px] text-zinc-500 truncate">
                  {tweak.target}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-zinc-300">
                  {language === 'ar' ? tweak.descriptionAr : tweak.descriptionEn}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                  {language === 'ar' ? tweak.impactAr : tweak.impactEn}
                </p>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-black/40 border border-white/[0.07]">
                  {tweak.options.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => handleSelect(tweak, opt)}
                      className={`px-2.5 py-1 rounded-md font-mono-tabular text-[11px] font-medium transition-colors whitespace-nowrap ${
                        tweak.currentValue === opt
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                {isModified && (
                  <button
                    onClick={() => onReset(tweak.id)}
                    className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400 hover:text-white transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>
                      {t(language, `تراجع (${tweak.defaultValue})`, `Reset (${tweak.defaultValue})`)}
                    </span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
