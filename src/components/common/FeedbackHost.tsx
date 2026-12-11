import React, { useEffect, useRef, useState } from 'react';
import {
  registerFeedbackListeners,
  type ActiveDialogRequest,
  type ToastItem,
  type ToastVariant,
} from '../../services/feedbackService';

const TOAST_STYLES: Record<
  ToastVariant,
  { container: string; icon: string; badge: string }
> = {
  success: {
    container: 'bg-emerald-950/95 text-white border-emerald-500/50',
    icon: '✓',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
  },
  error: {
    container: 'bg-rose-950/95 text-white border-rose-500/50',
    icon: '!',
    badge: 'bg-rose-500/20 text-rose-200 border-rose-400/30',
  },
  warning: {
    container: 'bg-amber-950/95 text-white border-amber-500/50',
    icon: '⚠',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
  },
  info: {
    container: 'bg-slate-900/95 text-white border-sky-500/40',
    icon: 'i',
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
  },
};

export const FeedbackHost: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialogQueue, setDialogQueue] = useState<ActiveDialogRequest[]>([]);
  const [promptValue, setPromptValue] = useState<string>('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timersRef = useRef<Map<string, number>>(new Map());

  const activeDialog = dialogQueue[0] ?? null;

  useEffect(() => {
    const timers = timersRef.current;
    const unregister = registerFeedbackListeners({
      onToast: (toast) => {
        setToasts((prev) => [...prev.slice(-3), toast]);
        const timerId = window.setTimeout(() => {
          setToasts((prev) => prev.filter((item) => item.id !== toast.id));
          timers.delete(toast.id);
        }, toast.durationMs);
        timers.set(toast.id, timerId);
      },
      onDialog: (dialog) => {
        setDialogQueue((prev) => [...prev, dialog]);
      },
    });

    return () => {
      unregister();
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (activeDialog?.kind === 'prompt') {
      setPromptValue(activeDialog.options.defaultValue);
      window.setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 20);
    }
  }, [activeDialog]);

  const dismissToast = (id: string) => {
    const timerId = timersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  };

  const closeCurrentDialog = (confirmed: boolean) => {
    if (!activeDialog) return;
    if (activeDialog.kind === 'confirm') {
      activeDialog.resolve(confirmed);
    } else {
      activeDialog.resolve(confirmed ? promptValue : null);
    }
    setDialogQueue((prev) => prev.slice(1));
  };

  useEffect(() => {
    if (!activeDialog) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCurrentDialog(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  return (
    <>
      {/* Hệ thống Toast thông báo nổi */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-4 right-4 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none print:hidden"
        >
          {toasts.map((toast) => {
            const style = TOAST_STYLES[toast.variant];
            return (
              <div
                key={toast.id}
                role="status"
                data-testid={`feedback-toast-${toast.variant}`}
                className={`pointer-events-auto rounded-2xl border shadow-2xl px-3.5 py-3 flex items-start gap-2.5 animate-slide-up backdrop-blur-xs ${style.container}`}
              >
                <span
                  className={`w-6 h-6 rounded-lg border flex items-center justify-center text-xs font-black shrink-0 mt-0.5 ${style.badge}`}
                >
                  {style.icon}
                </span>
                <div className="min-w-0 flex-1">
                  {toast.title && (
                    <p className="text-xs font-black tracking-tight mb-0.5">{toast.title}</p>
                  )}
                  <p className="text-xs sm:text-[13px] font-medium leading-relaxed whitespace-pre-line break-words">
                    {toast.message}
                  </p>
                  {toast.action && (
                    <button
                      type="button"
                      onClick={() => {
                        toast.action?.onClick();
                        dismissToast(toast.id);
                      }}
                      className="mt-2 px-2.5 py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] transition-colors cursor-pointer inline-flex items-center gap-1 shadow-xs"
                    >
                      {toast.action.label}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Đóng thông báo"
                  className="w-6 h-6 rounded-lg text-white/60 hover:text-white hover:bg-white/10 flex items-center justify-center text-xs font-bold shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Hộp thoại Xác nhận / Nhập liệu chuẩn giao diện hệ thống */}
      {activeDialog && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid={`feedback-modal-${activeDialog.kind}`}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs animate-fade-in print:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeCurrentDialog(false);
            }
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-slide-up">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center text-base font-black shrink-0 ${
                    activeDialog.kind === 'confirm' && activeDialog.options.variant === 'danger'
                      ? 'bg-rose-50 text-rose-600 border border-rose-200'
                      : 'bg-sky-50 text-sky-700 border border-sky-200'
                  }`}
                >
                  {activeDialog.kind === 'prompt'
                    ? '✏️'
                    : activeDialog.options.variant === 'danger'
                    ? '⚠️'
                    : 'ℹ️'}
                </span>
                <h3 className="text-base font-black text-slate-900 truncate">
                  {activeDialog.options.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => closeCurrentDialog(false)}
                aria-label="Đóng hộp thoại"
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center text-xs font-bold cursor-pointer shrink-0"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                closeCurrentDialog(true);
              }}
              className="p-5 space-y-4"
            >
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {activeDialog.options.message}
              </p>

              {activeDialog.kind === 'prompt' && (
                <input
                  ref={inputRef}
                  type="text"
                  data-testid="feedback-prompt-input"
                  value={promptValue}
                  onChange={(e) => setPromptValue(e.target.value)}
                  placeholder={activeDialog.options.placeholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  data-testid="feedback-dialog-cancel"
                  onClick={() => closeCurrentDialog(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  {activeDialog.options.cancelLabel}
                </button>
                <button
                  type="submit"
                  data-testid="feedback-dialog-confirm"
                  className={`px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-black transition-colors cursor-pointer shadow-xs ${
                    activeDialog.kind === 'confirm' && activeDialog.options.variant === 'danger'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-slate-900 hover:bg-slate-800'
                  }`}
                >
                  {activeDialog.options.confirmLabel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
