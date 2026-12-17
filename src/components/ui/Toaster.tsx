import { useStore } from "@nanostores/react";
import { $toasts, dismissToast, type ToastVariant } from "../../stores/toast";

const TOAST_STYLES: Record<ToastVariant, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  error: "border-red-200 bg-red-50 text-red-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  info: "border-neutral-200 bg-white text-neutral-900",
};

const INDICATOR_STYLES: Record<ToastVariant, string> = {
  success: "bg-emerald-600",
  error: "bg-red-600",
  warning: "bg-amber-600",
  info: "bg-neutral-800",
};

export default function Toaster() {
  const toasts = useStore($toasts);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifikasi"
      className="pointer-events-none fixed right-3 bottom-3 left-3 z-50 flex flex-col gap-2 sm:right-4 sm:bottom-4 sm:left-auto sm:w-full sm:max-w-sm"
    >
      {toasts.map((item) => {
        const isAlert = item.variant === "error" || item.variant === "warning";
        return (
          <div
            key={item.id}
            role={isAlert ? "alert" : "status"}
            aria-live={isAlert ? "assertive" : "polite"}
            className={`pointer-events-auto flex items-start gap-3 rounded border p-3.5 text-sm shadow-lg ${TOAST_STYLES[item.variant]}`}
          >
            <span
              aria-hidden="true"
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${INDICATOR_STYLES[item.variant]}`}
            />
            <div className="min-w-0 flex-1 space-y-1">
              {item.title ? (
                <p className="font-semibold leading-snug">{item.title}</p>
              ) : null}
              <p className="leading-snug">{item.message}</p>
              {item.link ? (
                <a
                  href={item.link.href}
                  className="inline-block text-xs font-semibold underline"
                >
                  {item.link.label}
                </a>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Tutup notifikasi"
              onClick={() => dismissToast(item.id)}
              className="shrink-0 rounded px-1.5 py-0.5 text-xs font-medium opacity-70 hover:opacity-100"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
