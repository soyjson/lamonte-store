import type { OrderStatus } from "../../types/api";
import { getOrderStatusMeta, type StatusTone } from "../../lib/format";

const TONE_STYLES: Record<StatusTone, string> = {
  amber: "border-amber-200 bg-amber-50 text-amber-800",
  green: "border-emerald-200 bg-emerald-50 text-emerald-800",
  neutral: "border-neutral-200 bg-neutral-100 text-neutral-700",
  red: "border-red-200 bg-red-50 text-red-700",
};

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
}

export function StatusBadge({ label, tone = "neutral" }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${TONE_STYLES[tone]}`}
    >
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, tone } = getOrderStatusMeta(status);
  return <StatusBadge label={label} tone={tone} />;
}
