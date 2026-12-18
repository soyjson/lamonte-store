import { toast as sonnerToast } from "sonner";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastLink {
  href: string;
  label: string;
}

export interface ShowToastOptions {
  title?: string;
  link?: ToastLink;
  durationMs?: number;
}

const DEFAULT_DURATION_MS: Record<ToastVariant, number> = {
  success: 4500,
  info: 4000,
  warning: 5500,
  error: 6000,
};

export function dismissToast(id?: string | number): void {
  sonnerToast.dismiss(id);
}

export function clearToasts(): void {
  sonnerToast.dismiss();
}

export function showToast(
  variant: ToastVariant,
  message: string,
  options: ShowToastOptions = {},
): string | number {
  const durationMs = options.durationMs ?? DEFAULT_DURATION_MS[variant];
  const duration = durationMs === 0 ? Infinity : durationMs;

  const action = options.link
    ? {
        label: options.link.label,
        onClick: () => {
          if (typeof window !== "undefined") {
            window.location.assign(options.link!.href);
          }
        },
      }
    : undefined;

  if (options.title) {
    return sonnerToast[variant](options.title, {
      description: message,
      duration,
      action,
    });
  }

  return sonnerToast[variant](message, {
    duration,
    action,
  });
}

export const toast = {
  success: (message: string, options?: ShowToastOptions) =>
    showToast("success", message, options),
  error: (message: string, options?: ShowToastOptions) =>
    showToast("error", message, options),
  warning: (message: string, options?: ShowToastOptions) =>
    showToast("warning", message, options),
  info: (message: string, options?: ShowToastOptions) =>
    showToast("info", message, options),
  dismiss: dismissToast,
  clear: clearToasts,
};
