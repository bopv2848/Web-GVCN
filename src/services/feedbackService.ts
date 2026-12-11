export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
  durationMs: number;
  action?: ToastAction;
}

export interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
}

export interface PromptDialogOptions {
  title?: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export type ActiveDialogRequest =
  | {
      kind: 'confirm';
      options: Required<ConfirmDialogOptions>;
      resolve: (value: boolean) => void;
    }
  | {
      kind: 'prompt';
      options: Required<PromptDialogOptions>;
      resolve: (value: string | null) => void;
    };

type ToastListener = (toast: ToastItem) => void;
type DialogListener = (dialog: ActiveDialogRequest) => void;

let toastListener: ToastListener | null = null;
let dialogListener: DialogListener | null = null;
let toastSeq = 0;

export function registerFeedbackListeners(handlers: {
  onToast: ToastListener;
  onDialog: DialogListener;
}): () => void {
  toastListener = handlers.onToast;
  dialogListener = handlers.onDialog;
  return () => {
    if (toastListener === handlers.onToast) toastListener = null;
    if (dialogListener === handlers.onDialog) dialogListener = null;
  };
}

export function inferToastVariant(message: string): ToastVariant {
  if (/^(❌|⛔|Lỗi\b)/i.test(message.trim())) return 'error';
  if (/^(⚠️|⚠|Cảnh báo)/i.test(message.trim())) return 'warning';
  if (/^(✅|✓|⭐|🔄|➡️|⚡|☁️|📋|🧹|↩️|🗑️|🎉)/.test(message.trim())) return 'success';
  return 'info';
}

export function showToast(
  message: string,
  variant: ToastVariant = 'info',
  options?: { title?: string; durationMs?: number; action?: ToastAction }
): void {
  if (!toastListener) return;
  toastSeq += 1;
  toastListener({
    id: `toast-${Date.now()}-${toastSeq}`,
    title: options?.title,
    message,
    variant,
    durationMs: options?.durationMs ?? (variant === 'error' ? 5500 : 4000),
    action: options?.action,
  });
}

export function confirmDialog(
  input: string | ConfirmDialogOptions
): Promise<boolean> {
  const normalized: ConfirmDialogOptions =
    typeof input === 'string' ? { message: input } : input;

  const isDestructive =
    normalized.variant === 'danger' ||
    /xóa|dọn sạch|hủy|hoàn tác|xếp lại|làm mới/i.test(normalized.message);

  const options: Required<ConfirmDialogOptions> = {
    title: normalized.title || (isDestructive ? 'Xác nhận thao tác' : 'Xác nhận'),
    message: normalized.message,
    confirmLabel: normalized.confirmLabel || (isDestructive ? 'Đồng ý thực hiện' : 'Xác nhận'),
    cancelLabel: normalized.cancelLabel || 'Hủy bỏ',
    variant: normalized.variant || (isDestructive ? 'danger' : 'default'),
  };

  if (!dialogListener) {
    return Promise.resolve(false);
  }

  return new Promise<boolean>((resolve) => {
    dialogListener?.({
      kind: 'confirm',
      options,
      resolve,
    });
  });
}

export function promptDialog(
  input: string | PromptDialogOptions
): Promise<string | null> {
  const normalized: PromptDialogOptions =
    typeof input === 'string' ? { message: input } : input;

  const options: Required<PromptDialogOptions> = {
    title: normalized.title || 'Nhập thông tin',
    message: normalized.message,
    defaultValue: normalized.defaultValue ?? '',
    placeholder: normalized.placeholder ?? 'Nhập nội dung...',
    confirmLabel: normalized.confirmLabel || 'Lưu lại',
    cancelLabel: normalized.cancelLabel || 'Hủy bỏ',
  };

  if (!dialogListener) {
    return Promise.resolve(null);
  }

  return new Promise<string | null>((resolve) => {
    dialogListener?.({
      kind: 'prompt',
      options,
      resolve,
    });
  });
}
