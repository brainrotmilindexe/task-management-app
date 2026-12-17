import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { Button, Modal } from './ui';
import { cx } from '../lib/utils';

export function ToastHost() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[76px] z-[95] flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:px-6"
      role="region"
      aria-label="Notifications"
    >
      <div aria-live="polite" aria-atomic="false" className="contents">
        {toasts.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info;
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 shadow-pop animate-slide-up"
            >
              <Icon
                size={18}
                aria-hidden="true"
                className={cx(
                  'shrink-0',
                  t.tone === 'success' ? 'text-success' : t.tone === 'error' ? 'text-error' : 'text-primary',
                )}
              />
              <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink">{t.message}</p>
              {t.actionLabel && t.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    t.onAction?.();
                    dismissToast(t.id);
                  }}
                  className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-semibold text-primary transition-colors hover:bg-primary-soft"
                >
                  {t.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ConfirmDialogHost() {
  const { confirmDialog, closeConfirm } = useApp();
  if (!confirmDialog) return null;
  const danger = confirmDialog.tone === 'danger';
  return (
    <Modal
      open={confirmDialog.open}
      onClose={closeConfirm}
      title={confirmDialog.title}
      size="sm"
      role="alertdialog"
      footer={
        <>
          <Button variant="secondary" onClick={closeConfirm}>
            {confirmDialog.cancelLabel ?? 'Cancel'}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            data-autofocus
            onClick={() => {
              confirmDialog.onConfirm();
              closeConfirm();
            }}
          >
            {confirmDialog.confirmLabel ?? 'Confirm'}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-muted">{confirmDialog.message}</p>
    </Modal>
  );
}
