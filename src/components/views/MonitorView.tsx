import { Activity, HardDrive, Square, Thermometer } from 'lucide-react';
import type { DeviceInfo, Language, ManagedApp, TelemetryPoint } from '../../types/arkan';
import { t } from '../../utils/i18n';
import { Sparkline } from '../Sparkline';

interface MonitorViewProps {
  language: Language;
  deviceInfo: DeviceInfo;
  telemetry: TelemetryPoint[];
  coreLoads: number[];
  apps: ManagedApp[];
  onKillProcess: (pkg: string) => void;
}

const PARTITIONS = [
  { name: '/system', used: 4.1, total: 4.5, fs: 'erofs (ro)' },
  { name: '/vendor', used: 1.4, total: 1.8, fs: 'erofs (ro)' },
  { name: '/data', used: 112.9, total: 249.7, fs: 'f2fs (rw)' },
  { name: '/cache', used: 0.14, total: 0.5, fs: 'ext4 (rw)' },
];

export function MonitorView({
  language,
  deviceInfo,
  telemetry,
  coreLoads,
  apps,
  onKillProcess,
}: MonitorViewProps) {
  const latest = telemetry[telemetry.length - 1] ?? { cpu: 20, ram: 46, temp: 36, time: '' };
  const runningApps = apps
    .filter((a) => a.running)
    .sort((a, b) => b.memoryMb - a.memoryMb);

  return (
    <div className="space-y-6 animate-view-in">
      <div>
        <h2 className="font-display text-xl font-bold text-white">
          {t(language, 'مراقبة النظام والموارد الحية', 'Real-Time System Monitor')}
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          {t(
            language,
            'تحديث مستمر لأنوية المعالج ARM64 والذاكرة والحرارة والأقسام والعمليات النشطة.',
            'Live tracking of ARM64 CPU cores, memory, thermals, storage partitions, and active processes.'
          )}
        </p>
      </div>

      {/* Live Telemetry Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span className="flex items-center gap-1.5">
              <Activity className="h-3.5 w-3.5" />
              {t(language, 'حمل المعالج', 'CPU Utilization')}
            </span>
            <span className="font-mono-tabular text-base font-semibold text-white">
              {latest.cpu}%
            </span>
          </div>
          <Sparkline values={telemetry.map((p) => p.cpu)} color="var(--accent)" height={92} />
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>{t(language, 'الذاكرة العشوائية', 'RAM Utilization')}</span>
            <span className="font-mono-tabular text-base font-semibold text-white">
              {latest.ram}%
            </span>
          </div>
          <Sparkline values={telemetry.map((p) => p.ram)} color="#3b82f6" height={92} />
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span className="flex items-center gap-1.5">
              <Thermometer className="h-3.5 w-3.5" />
              {t(language, 'درجة الحرارة', 'Thermal Zone')}
            </span>
            <span className="font-mono-tabular text-base font-semibold text-white">
              {latest.temp}°C
            </span>
          </div>
          <Sparkline values={telemetry.map((p) => p.temp)} min={25} max={55} color="#f59e0b" height={92} />
        </div>
      </section>

      {/* CPU Cores + Partitions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-bold text-white">
              {t(language, 'توزيع الأنوية الثمانية (ARM64)', '8-Core ARM64 Distribution')}
            </h3>
            <span className="font-mono-tabular text-xs text-zinc-500">
              {deviceInfo.arch}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {coreLoads.map((load, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-black/35 border border-white/[0.06] p-3.5"
              >
                <div className="flex items-center justify-between text-[11px] mb-2">
                  <span className="font-mono-tabular text-zinc-500">CPU {idx}</span>
                  <span className="font-mono-tabular font-semibold text-zinc-100">{load}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${load}%`,
                      backgroundColor: load > 75 ? '#ef4444' : 'var(--accent)',
                    }}
                  />
                </div>
                <div className="mt-2 font-mono-tabular text-[10px] text-zinc-600">
                  {idx < 2 ? 'Prime 3.1 GHz' : idx < 5 ? 'Perf 2.6 GHz' : 'Eff 1.9 GHz'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 glass-panel rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <HardDrive className="h-4.5 w-4.5 text-zinc-400" />
            <h3 className="font-display text-base font-bold text-white">
              {t(language, 'أقسام التخزين', 'Storage Partitions')}
            </h3>
          </div>
          <div className="space-y-4">
            {PARTITIONS.map((p) => {
              const pct = Math.round((p.used / p.total) * 100);
              return (
                <div key={p.name}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-mono-tabular text-zinc-200">
                      {p.name} <span className="text-zinc-600">{p.fs}</span>
                    </span>
                    <span className="font-mono-tabular text-zinc-400">
                      {p.used} / {p.total} GB ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-zinc-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Processes */}
      <section className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-white">
            {t(language, 'العمليات النشطة حالياً', 'Active Processes')}
          </h3>
          <span className="font-mono-tabular text-xs text-zinc-500">
            {runningApps.length} {t(language, 'عملية', 'running')}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] text-[11px] text-zinc-500">
                <th className="py-2.5 px-6 text-start font-medium">{t(language, 'العملية', 'Process')}</th>
                <th className="py-2.5 px-3 text-end font-medium">UID</th>
                <th className="py-2.5 px-3 text-end font-medium">CPU</th>
                <th className="py-2.5 px-3 text-end font-medium">RAM</th>
                <th className="py-2.5 px-6 text-end font-medium">{t(language, 'إنهاء', 'Stop')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {runningApps.map((proc) => (
                <tr key={proc.packageName} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-6">
                    <span className="font-medium text-zinc-200">{proc.name}</span>
                    <span className="ms-2 font-mono-tabular text-[11px] text-zinc-500">
                      {proc.packageName}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-end font-mono-tabular text-zinc-400">{proc.uid}</td>
                  <td className="py-3 px-3 text-end font-mono-tabular text-zinc-300">{proc.cpuPercent}%</td>
                  <td className="py-3 px-3 text-end font-mono-tabular text-zinc-200">{proc.memoryMb} MB</td>
                  <td className="py-3 px-6 text-end">
                    <button
                      onClick={() => onKillProcess(proc.packageName)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/[0.08] px-2.5 py-1 text-[11px] text-zinc-400 hover:border-red-500/30 hover:text-red-400 transition-colors"
                    >
                      <Square className="h-3 w-3" />
                      <span>Kill</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
