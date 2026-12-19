import type { OrderStatus } from "../../types/api";
import { getOrderStatusMeta, type StatusTone } from "../../lib/format";
import { Badge, type BadgeProps } from "./badge";

const TONE_TO_VARIANT: Record<StatusTone, BadgeProps["variant"]> = {
  amber: "warning",
  green: "greenSoft",
  neutral: "muted",
  red: "destructive",
};

interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
}

export function StatusBadge({ label, tone = "neutral" }: StatusBadgeProps) {
  return <Badge variant={TONE_TO_VARIANT[tone]}>{label}</Badge>;
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { label, tone } = getOrderStatusMeta(status);
  return <StatusBadge label={label} tone={tone} />;
}
