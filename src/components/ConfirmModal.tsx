import { AlertTriangle, ShieldCheck, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import type { ConfirmDialogState, Language } from '../types/arkan';
import { t } from '../utils/i18n';

interface ConfirmModalProps {
  dialog: ConfirmDialogState | null;
  language: Language;
  onClose: () => void;
}

export function ConfirmModal({ dialog, language, onClose }: ConfirmModalProps) {
  const [autoBackup, setAutoBackup] = useState(true);

  useEffect(() => {
    setAutoBackup(true);
  }, [dialog?.open, dialog?.title]);

  if (!dialog || !dialog.open) return null;

  const isHigh = dialog.risk === 'high';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#0e0e14] p-6 shadow-2xl animate-view-in">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl border shrink-0 ${
                isHigh
                  ? 'border-red-500/30 bg-red-500/10 text-red-400'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-400'
              }`}
            >
              {isHigh ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-white">
                {dialog.title}
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                {isHigh
                  ? t(language, 'عملية عالية الخطورة تتطلب موافقة صريحة', 'High-risk operation requires explicit approval')
                  : t(language, 'تأكيد تنفيذ العملية', 'Confirm operation')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label={t(language, 'إغلاق', 'Close')}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-300">
          {dialog.description}
        </p>

        {dialog.requireBackupOption !== false && (
          <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-xs text-zinc-300 hover:bg-white/[0.04] transition-colors">
            <input
              type="checkbox"
              checked={autoBackup}
              onChange={(e) => setAutoBackup(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            <span>
              {t(
                language,
                'إنشاء نسخة احتياطية تلقائية قبل التنفيذ لإمكانية التراجع',
                'Create an automatic backup snapshot before applying'
              )}
            </span>
          </label>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-white/[0.06] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            {t(language, 'إلغاء', 'Cancel')}
          </button>
          <button
            onClick={() => {
              dialog.onConfirm(autoBackup);
              onClose();
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isHigh
                ? 'bg-red-600 text-white hover:bg-red-500'
                : 'bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]'
            }`}
          >
            {dialog.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
