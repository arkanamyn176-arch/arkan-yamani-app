import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bot,
  Code2,
  Cpu,
  HardDrive,
  Puzzle,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Thermometer,
} from 'lucide-react';
import type {
  DeviceInfo,
  Language,
  LogEntry,
  ModuleConflict,
  RootAppPermission,
  RootBackendProfile,
  RootModule,
  TelemetryPoint,
  ViewId,
} from '../../types/arkan';
import { t } from '../../utils/i18n';
import { Sparkline } from '../Sparkline';

interface DashboardViewProps {
  language: Language;
  deviceInfo: DeviceInfo;
  activeProfile: RootBackendProfile;
  modules: RootModule[];
  permissions: RootAppPermission[];
  conflicts: ModuleConflict[];
  logs: LogEntry[];
  telemetry: TelemetryPoint[];
  backupsCount: number;
  onNavigate: (view: ViewId) => void;
}

export function DashboardView({
  language,
  deviceInfo,
  activeProfile,
  modules,
  permissions,
  conflicts,
  logs,
  telemetry,
  backupsCount,
  onNavigate,
}: DashboardViewProps) {
  const latest = telemetry[telemetry.length - 1] ?? { cpu: 22, ram: 46, temp: 36.4, time: '' };
  const enabledModules = modules.filter((m) => m.enabled).length;
  const grantedApps = permissions.filter((p) => p.policy === 'grant').length;
  const storagePercent = Math.round((deviceInfo.storageUsedGb / deviceInfo.storageTotalGb) * 100);
  const ArrowIcon = language === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6 animate-view-in">
      {/* Hero Focal Anchor — Luxury Obsidian Banner with ARKAN Shield */}
      <section className="glass-panel rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span>{deviceInfo.model}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">Android {deviceInfo.androidVersion}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{deviceInfo.arch}</span>
            </div>
            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              {t(
                language,
                'منصة التحكم الكاملة بصلاحيات الروت والنظام',
                'Unified Command Suite for Android Root Control'
              )}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400 max-w-xl">
              {t(
                language,
                `محرك نشط: ${activeProfile.name} ${activeProfile.id === 'none' ? '(وضع القراءة فقط)' : activeProfile.version} — وضع SELinux: ${deviceInfo.selinux}. بيئة معاينة تفاعلية محلية متصلة بقاعدة بيانات المتصفح وبمخططات Kotlin أصلية قابلة للتصدير.`,
                `Active backend: ${activeProfile.name} ${activeProfile.id === 'none' ? '(read-only)' : activeProfile.version} — SELinux: ${deviceInfo.selinux}. Interactive local workspace paired with exportable native Kotlin blueprints.`
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('engine')}
              className="flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              <Cpu className="h-4 w-4 shrink-0" />
              <span>{t(language, 'إدارة محرك الروت', 'Manage Root Engine')}</span>
            </button>
            <button
              onClick={() => onNavigate('terminal')}
              className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-200 hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
            >
              <Terminal className="h-4 w-4 shrink-0" />
              <span>{t(language, 'فتح الطرفية', 'Open Terminal')}</span>
            </button>
            <button
              onClick={() => onNavigate('architecture')}
              className="flex items-center gap-2 rounded-lg border border-white/[0.08] px-4 py-2.5 text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors whitespace-nowrap shrink-0"
            >
              <Code2 className="h-4 w-4 shrink-0" />
              <span>{t(language, 'معمارية Kotlin', 'Kotlin Blueprint')}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-0 bg-black overflow-hidden">
          <img
            src="./assets/arkan-banner.jpg"
            alt="ARKAN ROOT Obsidian Crimson Shield"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060608]/80 via-transparent to-transparent lg:bg-gradient-to-r lg:from-transparent lg:to-[#0c0c10]/30 pointer-events-none" />
        </div>
      </section>

      {/* Primary Live Metrics Strip — 4 Equal Columns Below Hero */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-panel rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t(language, 'المعالج (CPU)', 'Processor Load')}</span>
            <Activity className="h-4 w-4 text-zinc-500" />
          </div>
          <div className="font-mono-tabular text-2xl font-semibold text-white">
            {latest.cpu}%
          </div>
          <Sparkline values={telemetry.map((p) => p.cpu)} color="var(--accent)" height={44} />
        </div>

        <div className="glass-panel rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t(language, 'الذاكرة (RAM)', 'Memory Usage')}</span>
            <Cpu className="h-4 w-4 text-zinc-500" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-2xl font-semibold text-white">
              {latest.ram}%
            </span>
            <span className="font-mono-tabular text-xs text-zinc-500">
              {((deviceInfo.ramTotalMb * latest.ram) / 100 / 1024).toFixed(1)} / 16 GB
            </span>
          </div>
          <Sparkline values={telemetry.map((p) => p.ram)} color="#3b82f6" height={44} />
        </div>

        <div className="glass-panel rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t(language, 'حرارة المعالج', 'Thermal Sensor')}</span>
            <Thermometer className="h-4 w-4 text-zinc-500" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-2xl font-semibold text-white">
              {latest.temp}°C
            </span>
            <span className="text-xs text-zinc-500">
              {latest.temp > 42 ? t(language, 'مرتفعة', 'Elevated') : t(language, 'مستقرة', 'Nominal')}
            </span>
          </div>
          <Sparkline values={telemetry.map((p) => p.temp)} min={25} max={55} color="#f59e0b" height={44} />
        </div>

        <div className="glass-panel rounded-xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t(language, 'التخزين الداخلي', 'Internal Storage')}</span>
            <HardDrive className="h-4 w-4 text-zinc-500" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-mono-tabular text-2xl font-semibold text-white">
              {storagePercent}%
            </span>
            <span className="font-mono-tabular text-xs text-zinc-500">
              {deviceInfo.storageUsedGb} / {deviceInfo.storageTotalGb} GB
            </span>
          </div>
          <div className="mt-2 h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full bg-zinc-200 transition-all duration-300"
              style={{ width: `${storagePercent}%` }}
            />
          </div>
          <div className="text-[11px] text-zinc-500">
            {t(language, 'نسخ احتياطية محفوظة:', 'Saved snapshots:')} <span className="font-mono-tabular text-zinc-300">{backupsCount}</span>
          </div>
        </div>
      </section>

      {/* Active Conflicts Notice + Secondary Operational Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Status & Quick Actions */}
        <div className="xl:col-span-5 glass-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-white">
              {t(language, 'حالة النظام والوصول السريع', 'System Summary & Quick Access')}
            </h3>
            <span className="font-mono-tabular text-xs text-zinc-500">
              {deviceInfo.kernel.split('-')[0]}
            </span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            <button
              onClick={() => onNavigate('modules')}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-start hover:bg-white/[0.02] -mx-2 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Puzzle className="h-4.5 w-4.5 text-zinc-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-zinc-100">
                    {t(language, 'الوحدات النشطة', 'Active Modules')}
                  </div>
                  <div className="text-xs text-zinc-500">
                    <span className="font-mono-tabular">{enabledModules} / {modules.length}</span>
                    {conflicts.length > 0 && (
                      <span className="text-amber-400">
                        {' '}· {t(language, `${conflicts.length} تعارض مكتشف`, `${conflicts.length} conflict(s)`)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <ArrowIcon className="h-4 w-4 text-zinc-600 shrink-0" />
            </button>

            <button
              onClick={() => onNavigate('permissions')}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-start hover:bg-white/[0.02] -mx-2 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ShieldCheck className="h-4.5 w-4.5 text-zinc-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-zinc-100">
                    {t(language, 'تطبيقات الروت المصرح لها', 'Authorized Root Apps')}
                  </div>
                  <div className="text-xs text-zinc-500">
                    <span className="font-mono-tabular">{grantedApps}</span> {t(language, 'مسموح من أصل', 'granted out of')}{' '}
                    <span className="font-mono-tabular">{permissions.length}</span>
                  </div>
                </div>
              </div>
              <ArrowIcon className="h-4 w-4 text-zinc-600 shrink-0" />
            </button>

            <button
              onClick={() => onNavigate('recovery')}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-start hover:bg-white/[0.02] -mx-2 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <ShieldAlert className="h-4.5 w-4.5 text-zinc-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-zinc-100">
                    {t(language, 'مركز التشخيص والاستعادة', 'Recovery & Diagnostics')}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {conflicts.length > 0 || deviceInfo.selinux !== 'Enforcing'
                      ? t(language, 'يُنصح بمراجعة التنبيهات الأمنية', 'Review recommended security checks')
                      : t(language, 'لا توجد مشكلات حرجة', 'No critical issues detected')}
                  </div>
                </div>
              </div>
              <ArrowIcon className="h-4 w-4 text-zinc-600 shrink-0" />
            </button>

            <button
              onClick={() => onNavigate('ai')}
              className="w-full py-3.5 flex items-center justify-between gap-3 text-start hover:bg-white/[0.02] -mx-2 px-2 rounded-lg transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Bot className="h-4.5 w-4.5 text-[var(--accent-hover)] shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium text-zinc-100">
                    {t(language, 'تحليل المساعد الذكي', 'AI Diagnostics Assistant')}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {t(language, 'يشرح التعارضات ويقترح حلولاً قابلة للتراجع', 'Analyzes conflicts and suggests safe rollbacks')}
                  </div>
                </div>
              </div>
              <ArrowIcon className="h-4 w-4 text-zinc-600 shrink-0" />
            </button>
          </div>
        </div>

        {/* Right: Recent Audit Activity */}
        <div className="xl:col-span-7 glass-panel rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-display text-base font-bold text-white">
              {t(language, 'أحدث عمليات سجل التدقيق', 'Recent Audit Activity')}
            </h3>
            <button
              onClick={() => onNavigate('logs')}
              className="text-xs font-medium text-[var(--accent-hover)] hover:underline whitespace-nowrap shrink-0"
            >
              {t(language, 'عرض السجل الكامل', 'View all logs')}
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] text-[11px] font-medium text-zinc-500">
                  <th className="py-2.5 text-start font-medium">{t(language, 'الوقت', 'Time')}</th>
                  <th className="py-2.5 text-start font-medium">{t(language, 'المستوى', 'Level')}</th>
                  <th className="py-2.5 text-start font-medium">{t(language, 'المصدر', 'Source')}</th>
                  <th className="py-2.5 text-start font-medium">{t(language, 'الحدث', 'Event')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {logs.slice(0, 6).map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 pe-3 font-mono-tabular text-[11px] text-zinc-500 whitespace-nowrap">
                      {log.timestamp.slice(11)}
                    </td>
                    <td className="py-3 pe-3 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-mono-tabular font-semibold ${
                          log.level === 'ERROR'
                            ? 'text-red-400'
                            : log.level === 'WARN'
                              ? 'text-amber-400'
                              : log.level === 'AUDIT'
                                ? 'text-zinc-200'
                                : 'text-zinc-500'
                        }`}
                      >
                        {log.level}
                      </span>
                    </td>
                    <td className="py-3 pe-3 font-mono-tabular text-[11px] text-zinc-400 whitespace-nowrap">
                      {log.source}
                    </td>
                    <td className="py-3 text-[12.5px] text-zinc-300 truncate max-w-[320px]">
                      {log.message}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
