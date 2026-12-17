import { atom } from "nanostores";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastLink {
  href: string;
  label: string;
}

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: string;
  link?: ToastLink;
  durationMs: number;
}

export interface ShowToastOptions {
  title?: string;
  link?: ToastLink;
  durationMs?: number;
}

const MAX_TOASTS = 5;
const DEFAULT_DURATION_MS: Record<ToastVariant, number> = {
  success: 4500,
  info: 4000,
  warning: 5500,
  error: 6000,
};

let seq = 0;
const timers = new Map<string, ReturnType<typeof setTimeout>>();

export const $toasts = atom<ToastItem[]>([]);

function clearTimer(id: string) {
  const existing = timers.get(id);
  if (existing !== undefined) {
    clearTimeout(existing);
    timers.delete(id);
  }
}

export function dismissToast(id: string): void {
  clearTimer(id);
  $toasts.set($toasts.get().filter((t) => t.id !== id));
}

export function clearToasts(): void {
  for (const id of timers.keys()) {
    clearTimer(id);
  }
  $toasts.set([]);
}

export function showToast(
  variant: ToastVariant,
  message: string,
  options: ShowToastOptions = {},
): string {
  const id = `toast-${Date.now()}-${++seq}`;
  const durationMs = options.durationMs ?? DEFAULT_DURATION_MS[variant];

  const nextItem: ToastItem = {
    id,
    variant,
    title: options.title,
    message,
    link: options.link,
    durationMs,
  };

  const current = $toasts.get();
  const next = [...current, nextItem];
  if (next.length > MAX_TOASTS) {
    const dropped = next.splice(0, next.length - MAX_TOASTS);
    for (const item of dropped) {
      clearTimer(item.id);
    }
  }
  $toasts.set(next);

  if (durationMs > 0) {
    const timer = setTimeout(() => dismissToast(id), durationMs);
    timers.set(id, timer);
  }

  return id;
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
