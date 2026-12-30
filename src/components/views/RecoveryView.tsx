import { AlertTriangle, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import type {
  BackupSnapshot,
  ConfirmDialogState,
  DeviceInfo,
  Language,
  ModuleConflict,
  RootBackendId,
  SystemTweak,
  ViewId,
} from '../../types/arkan';
import { t } from '../../utils/i18n';

interface RecoveryViewProps {
  language: Language;
  deviceInfo: DeviceInfo;
  activeBackend: RootBackendId;
  conflicts: ModuleConflict[];
  tweaks: SystemTweak[];
  backups: BackupSnapshot[];
  onFixSELinux: () => void;
  onResetTweak: (id: string) => void;
  onDisableModule: (id: string) => void;
  onEnterSafeMode: () => void;
  onRestoreLatest: (id: string) => void;
  onNavigate: (view: ViewId) => void;
  onConfirm: (dialog: ConfirmDialogState) => void;
}

interface DiagnosticCheck {
  id: string;
  ok: boolean;
  severity: 'ok' | 'warn' | 'err';
  title: string;
  detail: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function RecoveryView({
  language,
  deviceInfo,
  activeBackend,
  conflicts,
  tweaks,
  backups,
  onFixSELinux,
  onResetTweak,
  onDisableModule,
  onEnterSafeMode,
  onRestoreLatest,
  onNavigate,
  onConfirm,
}: RecoveryViewProps) {
  const highRiskModified = tweaks.filter((tw) => tw.risk === 'high' && tw.applied);
  const latestBackup = backups[0];

  const checks: DiagnosticCheck[] = [
    {
      id: 'selinux',
      ok: deviceInfo.selinux === 'Enforcing',
      severity: deviceInfo.selinux === 'Enforcing' ? 'ok' : 'err',
      title: t(language, 'سياسة SELinux', 'SELinux Enforcement'),
      detail:
        deviceInfo.selinux === 'Enforcing'
          ? t(language, 'النظام يعمل بالوضع الأمني الإلزامي Enforcing.', 'System is running in mandatory Enforcing mode.')
          : t(language, 'وضع Permissive يضعف العزل الأمني للنواة.', 'Permissive mode weakens kernel MAC isolation.'),
      actionLabel: deviceInfo.selinux !== 'Enforcing' ? t(language, 'استعادة Enforcing', 'Restore Enforcing') : undefined,
      onAction: onFixSELinux,
    },
    {
      id: 'conflicts',
      ok: conflicts.length === 0,
      severity: conflicts.length === 0 ? 'ok' : 'warn',
      title: t(language, 'تعارضات الوحدات النشطة', 'Active Module Conflicts'),
      detail:
        conflicts.length === 0
          ? t(language, 'لا توجد تصادمات مسارات أو خصائص بين الوحدات.', 'No path or property collisions detected.')
          : t(
              language,
              `تم رصد ${conflicts.length} تعارض يحتاج إلى معالجة.`,
              `${conflicts.length} conflict(s) detected across enabled modules.`
            ),
      actionLabel:
        conflicts.length > 0 ? t(language, 'تعطيل الوحدة المتعارضة', 'Disable conflicting') : undefined,
      onAction:
        conflicts.length > 0
          ? () => onDisableModule(conflicts[0].moduleIds[conflicts[0].moduleIds.length - 1])
          : undefined,
    },
    {
      id: 'tweaks',
      ok: highRiskModified.length === 0,
      severity: highRiskModified.length === 0 ? 'ok' : 'warn',
      title: t(language, 'التعديلات عالية الخطورة', 'High-Risk System Tweaks'),
      detail:
        highRiskModified.length === 0
          ? t(language, 'لا توجد تعديلات نواة عالية الخطورة مفعّلة.', 'No high-risk kernel tweaks currently active.')
          : t(
              language,
              `تعديل مفعّل: ${highRiskModified.map((tw) => tw.target).join(', ')}`,
              `Active: ${highRiskModified.map((tw) => tw.target).join(', ')}`
            ),
      actionLabel:
        highRiskModified.length > 0 ? t(language, 'إرجاع للقيمة الأصلية', 'Revert tweak') : undefined,
      onAction: highRiskModified.length > 0 ? () => onResetTweak(highRiskModified[0].id) : undefined,
    },
    {
      id: 'backups',
      ok: backups.length > 0,
      severity: backups.length > 0 ? 'ok' : 'warn',
      title: t(language, 'توفر نقاط الاستعادة', 'Backup Readiness'),
      detail:
        backups.length > 0
          ? t(
              language,
              `يتوفر ${backups.length} نسخة احتياطية محلية. أحدثها: ${latestBackup.name}.`,
              `${backups.length} local snapshot(s) ready. Latest: ${latestBackup.name}.`
            )
          : t(language, 'لا توجد نسخ احتياطية محفوظة حالياً.', 'No local recovery snapshots found.'),
      actionLabel:
        backups.length === 0 ? t(language, 'إنشاء نسخة الآن', 'Create backup') : undefined,
      onAction: backups.length === 0 ? () => onNavigate('backup') : undefined,
    },
    {
      id: 'root_backend',
      ok: activeBackend !== 'none',
      severity: activeBackend !== 'none' ? 'ok' : 'warn',
      title: t(language, 'حالة محرك الروت', 'Root Backend Engine'),
      detail:
        activeBackend !== 'none'
          ? t(language, `المحرك النشط متصل: ${activeBackend}`, `Active backend ready: ${activeBackend}`)
          : t(language, 'النظام يعمل في وضع القراءة فقط (بدون روت).', 'Running in unrooted read-only mode.'),
    },
  ];

  const issuesCount = checks.filter((c) => !c.ok).length;

  return (
    <div className="space-y-6 animate-view-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {t(language, 'مركز التشخيص والاستعادة الآمنة', 'Recovery & Safety Center')}
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {t(
              language,
              'اكتشاف تلقائي للمشكلات وتقديم حلول آمنة مع إمكانية تفعيل الوضع الآمن أو استعادة آخر نسخة نظيفة.',
              'Automated health diagnostics, targeted fixes, Safe Mode reset, and clean snapshot recovery.'
            )}
          </p>
        </div>

        <button
          onClick={() =>
            onConfirm({
              open: true,
              title: t(language, 'تفعيل الوضع الآمن (Safe Mode)', 'Activate Safe Mode'),
              description: t(
                language,
                'سيتم تعطيل جميع الوحدات، إرجاع كل التعديلات إلى قيم المصنع، وضبط SELinux على Enforcing مع أخذ نسخة احتياطية تلقائية قبل التنفيذ.',
                'Disables all modules, reverts all tweaks to defaults, and restores SELinux to Enforcing after creating a backup.'
              ),
              confirmLabel: t(language, 'تفعيل الوضع الآمن', 'Enter Safe Mode'),
              risk: 'high',
              requireBackupOption: false,
              onConfirm: onEnterSafeMode,
            })
          }
          className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 transition-colors whitespace-nowrap shrink-0"
        >
          <ShieldAlert className="h-4 w-4" />
          <span>{t(language, 'تفعيل الوضع الآمن', 'Safe Mode Reset')}</span>
        </button>
      </div>

      {/* Diagnostic Summary */}
      <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-zinc-400">
            {t(language, 'نتيجة الفحص الآلي للنظام', 'Automated Diagnostic Summary')}
          </div>
          <div className="mt-1 font-display text-lg font-bold text-white">
            {issuesCount === 0
              ? t(language, 'جميع فحوصات الأمان والاستقرار سليمة', 'All safety and stability checks passed')
              : t(
                  language,
                  `تم العثور على ${issuesCount} ملاحظة تحتاج مراجعة`,
                  `${issuesCount} item(s) require attention`
                )}
          </div>
        </div>

        {latestBackup && (
          <button
            onClick={() =>
              onConfirm({
                open: true,
                title: t(language, 'استعادة آخر نسخة احتياطية', 'Restore Latest Snapshot'),
                description: t(
                  language,
                  `سيتم الرجوع إلى الحالة المحفوظة "${latestBackup.name}".`,
                  `Rolls back configuration to "${latestBackup.name}".`
                ),
                confirmLabel: t(language, 'استعادة', 'Restore'),
                risk: 'medium',
                requireBackupOption: false,
                onConfirm: () => onRestoreLatest(latestBackup.id),
              })
            }
            className="flex items-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t(language, 'استعادة آخر نقطة حفظ', 'Restore Latest Snapshot')}</span>
          </button>
        )}
      </div>

      {/* Checklist */}
      <div className="glass-panel rounded-2xl divide-y divide-white/[0.06]">
        {checks.map((item) => (
          <div
            key={item.id}
            className="p-5 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3 min-w-0">
              {item.ok ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle
                  className={`h-5 w-5 shrink-0 mt-0.5 ${
                    item.severity === 'err' ? 'text-red-400' : 'text-amber-400'
                  }`}
                />
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">{item.title}</div>
                <div className="mt-0.5 text-xs text-zinc-400">{item.detail}</div>
              </div>
            </div>

            {item.actionLabel && item.onAction && (
              <button
                onClick={item.onAction}
                className="rounded-lg border border-white/[0.12] bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-white/[0.1] transition-colors whitespace-nowrap shrink-0"
              >
                {item.actionLabel}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
