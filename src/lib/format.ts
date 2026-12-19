import type { ISODateString, OrderStatus } from "../types/api";

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
});

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
});

/** Format integer IDR tanpa spasi setelah Rp (contoh: 125000 -> "Rp125.000"). */
export function formatIdr(amount: number): string {
  if (!Number.isFinite(amount)) return "Rp0";
  return idrFormatter
    .format(Math.trunc(amount))
    .replace(/Rp[\s\u00A0]+/g, "Rp");
}

/** Format string ISO 8601 ke tanggal & jam lokal Indonesia. */
export function formatDateTime(iso: ISODateString | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return dateTimeFormatter.format(date);
}

/** Format string ISO 8601 ke tanggal lokal Indonesia (tanpa jam). */
export function formatDate(iso: ISODateString | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return dateFormatter.format(date);
}

export type StatusTone = "amber" | "green" | "neutral" | "red";

const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; tone: StatusTone }
> = {
  pending_payment: { label: "Menunggu Pembayaran", tone: "amber" },
  paid: { label: "Lunas", tone: "green" },
  expired: { label: "Kedaluwarsa", tone: "neutral" },
  cancelled: { label: "Dibatalkan", tone: "red" },
};

export function getOrderStatusMeta(status: OrderStatus): {
  label: string;
  tone: StatusTone;
} {
  return ORDER_STATUS_META[status];
}
