import { Check, Cpu, RefreshCw, Shield, X } from 'lucide-react';
import { useState } from 'react';
import { ROOT_BACKENDS } from '../../data/seedData';
import type { ConfirmDialogState, DeviceInfo, Language, RootBackendId, SELinuxMode } from '../../types/arkan';
import { t } from '../../utils/i18n';

interface RootEngineViewProps {
  language: Language;
  activeBackend: RootBackendId;
  deviceInfo: DeviceInfo;
  onSwitchBackend: (id: RootBackendId, autoBackup: boolean) => void;
  onSetSELinux: (mode: SELinuxMode, autoBackup: boolean) => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
}

const ORDER: RootBackendId[] = ['magisk', 'kernelsu', 'kernelsu_next', 'none'];

export function RootEngineView({
  language,
  activeBackend,
  deviceInfo,
  onSwitchBackend,
  onSetSELinux,
  onConfirm,
}: RootEngineViewProps) {
  const [probing, setProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<string | null>(null);

  const profile = ROOT_BACKENDS[activeBackend];

  const runProbe = () => {
    setProbing(true);
    setProbeResult(null);
    window.setTimeout(() => {
      setProbing(false);
      setProbeResult(
        t(
          language,
          `اكتمل الفحص: المحرك النشط ${profile.name} (${profile.version}) · المعمارية ${deviceInfo.arch} · وضع SELinux: ${deviceInfo.selinux}`,
          `Probe complete: active adapter ${profile.name} (${profile.version}) · arch ${deviceInfo.arch} · SELinux: ${deviceInfo.selinux}`
        )
      );
    }, 550);
  };

  const requestBackendSwitch = (id: RootBackendId) => {
    if (id === activeBackend) return;
    onConfirm({
      open: true,
      title: t(language, `التبديل إلى ${ROOT_BACKENDS[id].name}`, `Switch to ${ROOT_BACKENDS[id].name}`),
      description: t(
        language,
        'سيتم إعادة فحص قدرات النظام وتوافق الوحدات المفعّلة مع المحرك الجديد تلقائياً دون افتراض دعم ميزات غير متوفرة.',
        'System capabilities and active module compatibility will be re-evaluated automatically without assuming unsupported features.'
      ),
      confirmLabel: t(language, 'تأكيد التبديل', 'Confirm Switch'),
      risk: id === 'none' ? 'high' : 'medium',
      onConfirm: (autoBackup) => onSwitchBackend(id, autoBackup),
    });
  };

  const requestSELinux = (mode: SELinuxMode) => {
    if (mode === deviceInfo.selinux) return;
    onConfirm({
      open: true,
      title: t(language, `تغيير وضع SELinux إلى ${mode}`, `Set SELinux to ${mode}`),
      description:
        mode === 'Permissive'
          ? t(
              language,
              'تحذير أمني: وضع Permissive يوقف فرض سياسات الوصول الإلزامية ويُضعف حماية النظام. يُستخدم فقط للتشخيص المؤقت.',
              'Security warning: Permissive mode stops enforcing mandatory access controls. Use only for temporary debugging.'
            )
          : t(
              language,
              'سيتم استعادة الوضع الأمني الكامل Enforcing لحماية نواة Android والعمليات.',
              'Restores full Enforcing mandatory access control posture.'
            ),
      confirmLabel: t(language, 'تطبيق الوضع', 'Apply Mode'),
      risk: mode === 'Permissive' ? 'high' : 'low',
      onConfirm: (autoBackup) => onSetSELinux(mode, autoBackup),
    });
  };

  return (
    <div className="space-y-6 animate-view-in">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {t(language, 'محرك الروت واكتشاف القدرات', 'Root Engine & Capability Matrix')}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t(
              language,
              'واجهات تكامل منفصلة لـ Magisk و KernelSU و KernelSU Next مع اكتشاف تلقائي للميزات المدعومة فقط.',
              'Decoupled backend adapters for Magisk, KernelSU, and KernelSU Next with automatic capability gating.'
            )}
          </p>
        </div>

        <button
          onClick={runProbe}
          disabled={probing}
          className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.08] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${probing ? 'animate-spin' : ''}`} />
          <span>{t(language, 'إعادة فحص البيئة', 'Re-probe Environment')}</span>
        </button>
      </div>

      {probeResult && (
        <div className="glass-panel rounded-xl px-4 py-3 text-xs text-zinc-200 border border-[var(--accent-border)]">
          {probeResult}
        </div>
      )}

      {/* Backend Adapter Selector */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {ORDER.map((id) => {
          const item = ROOT_BACKENDS[id];
          const isActive = id === activeBackend;
          return (
            <button
              key={id}
              onClick={() => requestBackendSwitch(id)}
              className={`text-start rounded-xl p-5 transition-colors border ${
                isActive
                  ? 'bg-[var(--accent-soft)] border-[var(--accent-border)]'
                  : 'glass-panel hover:bg-white/[0.04] border-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-bold text-white">{item.name}</span>
                <span className={`text-[11px] font-medium ${isActive ? 'text-[var(--accent-hover)]' : 'text-zinc-500'}`}>
                  {isActive ? t(language, 'نشط', 'Active') : t(language, 'تفعيل', 'Select')}
                </span>
              </div>
              <div className="mt-2 font-mono-tabular text-xs text-zinc-400">
                {item.version} · {item.daemonName}
              </div>
              <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-zinc-500">
                <span>{item.apiLevel}</span>
                <span className="font-mono-tabular">
                  {item.capabilities.filter((c) => c.supported).length}/{item.capabilities.length}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Hardware & SELinux Posture + Capabilities Matrix */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-4.5 w-4.5 text-[var(--accent-hover)]" />
            <h3 className="font-display text-base font-bold text-white">
              {t(language, 'مواصفات الجهاز والحماية', 'Device & Security Posture')}
            </h3>
          </div>

          <dl className="divide-y divide-white/[0.06] text-xs">
            {[
              [t(language, 'الطراز', 'Model'), `${deviceInfo.manufacturer} ${deviceInfo.model}`],
              [t(language, 'المعمارية', 'Architecture'), deviceInfo.arch],
              [t(language, 'إصدار Android', 'Android'), deviceInfo.androidVersion],
              [t(language, 'النواة (Kernel)', 'Kernel'), deviceInfo.kernel],
              [t(language, 'مسار su', 'su Binary'), profile.suPath],
              [t(language, 'مسار الوحدات', 'Modules Dir'), profile.moduleDir],
              [t(language, 'البوت لودر', 'Bootloader'), deviceInfo.bootloaderUnlocked ? t(language, 'مفتوح', 'Unlocked') : t(language, 'مقفل', 'Locked')],
            ].map(([label, val]) => (
              <div key={String(label)} className="py-2.5 flex items-center justify-between gap-4">
                <dt className="text-zinc-500">{label}</dt>
                <dd className="font-mono-tabular text-zinc-200 text-end truncate">{val}</dd>
              </div>
            ))}
          </dl>

          <div className="pt-2">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-300 mb-2.5">
              <Shield className="h-3.5 w-3.5 text-zinc-400" />
              <span>{t(language, 'وضع SELinux', 'SELinux Mode')}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-black/40 border border-white/[0.06]">
              {(['Enforcing', 'Permissive'] as SELinuxMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => requestSELinux(mode)}
                  className={`py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    deviceInfo.selinux === mode
                      ? mode === 'Permissive'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                      : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
          <h3 className="font-display text-base font-bold text-white mb-1">
            {t(language, 'مصفوفة القدرات المكتشفة تلقائياً', 'Detected Capability Matrix')}
          </h3>
          <p className="text-xs text-zinc-500 mb-4">
            {t(
              language,
              `لا يفترض المحرك توفر أي ميزة غير مدعومة في ${profile.name}.`,
              `Unsupported features are explicitly disabled when running ${profile.name}.`
            )}
          </p>

          <div className="divide-y divide-white/[0.06]">
            {profile.capabilities.map((cap) => (
              <div key={cap.id} className="py-3.5 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-zinc-100">
                    {language === 'ar' ? cap.labelAr : cap.labelEn}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-500">
                    {language === 'ar' ? cap.detailAr : cap.detailEn}
                  </div>
                </div>
                <span
                  className={`flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 ${
                    cap.supported ? 'text-emerald-400' : 'text-zinc-500'
                  }`}
                >
                  {cap.supported ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>{t(language, 'مدعوم', 'Supported')}</span>
                    </>
                  ) : (
                    <>
                      <X className="h-3.5 w-3.5" />
                      <span>{t(language, 'غير متاح', 'Unavailable')}</span>
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
