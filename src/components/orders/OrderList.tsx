import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Providers from "../Providers";
import Alert from "../ui/Alert";
import { OrderStatusBadge } from "../ui/StatusBadge";
import { ApiError } from "../../lib/api";
import { formatDateTime, formatIdr } from "../../lib/format";
import { ordersListQueryOptions } from "../../lib/orders-query";
import type { OrderListResponse, OrderStatus } from "../../types/api";

type StatusFilter = "all" | OrderStatus;

const STATUS_FILTERS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "Semua" },
  { value: "pending_payment", label: "Menunggu Pembayaran" },
  { value: "paid", label: "Lunas" },
  { value: "expired", label: "Kedaluwarsa" },
  { value: "cancelled", label: "Dibatalkan" },
];

interface OrderListProps {
  initialData: OrderListResponse | null;
  initialError: string | null;
}

function OrderListInner({ initialData, initialError }: OrderListProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const { data, isPending, isFetching, error, refetch } = useQuery({
    ...ordersListQueryOptions(),
    initialData: initialData ?? undefined,
  });

  const orders = data?.data ?? [];
  const filteredOrders =
    statusFilter === "all"
      ? orders
      : orders.filter((order) => order.status === statusFilter);

  const errorMessage =
    error instanceof ApiError
      ? error.message || `Gagal memuat pesanan (${error.status}).`
      : error
        ? "Gagal memuat daftar pesanan."
        : !data && initialError
          ? initialError
          : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter status pesanan"
          className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0"
        >
          {STATUS_FILTERS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors sm:py-1.5 ${
                  active
                    ? "border-brand-green bg-brand-green text-white"
                    : "border-neutral-300 bg-white text-neutral-700 hover:border-brand-green/50 hover:bg-brand-green-soft/40"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={isFetching}
          onClick={() => void refetch()}
          className="self-start rounded-lg border border-neutral-300 bg-white px-3 py-2 text-xs font-semibold hover:bg-neutral-50 disabled:opacity-50 sm:self-auto sm:py-1.5"
        >
          {isFetching ? "Memperbarui…" : "Muat Ulang"}
        </button>
      </div>

      {errorMessage ? (
        <Alert variant="error" className="flex items-center justify-between gap-4">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="shrink-0 rounded border border-red-300 bg-white px-3 py-1 text-xs font-medium text-red-700"
          >
            Coba Lagi
          </button>
        </Alert>
      ) : null}

      {isPending && !data ? (
        <div aria-busy="true" className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded border border-neutral-200 bg-neutral-100"
            />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <section className="rounded-xl border border-neutral-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-ink">
            {orders.length === 0
              ? "Belum ada pesanan."
              : "Tidak ada pesanan dengan status ini."}
          </p>
          {orders.length === 0 ? (
            <a
              href="/products"
              className="mt-3 inline-block rounded-lg bg-brand-green px-4 py-2 text-sm font-semibold text-white hover:bg-brand-green-dark"
            >
              Mulai Belanja
            </a>
          ) : null}
        </section>
      ) : (
        <ul className="space-y-3">
          {filteredOrders.map((order) => (
            <li
              key={order.id}
              className="rounded-xl border border-neutral-200 bg-white p-5 transition-all hover:border-brand-green/60 hover:shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/orders/${order.id}`}
                      className="font-mono text-sm font-bold text-ink hover:text-brand-green hover:underline"
                    >
                      {order.orderNumber}
                    </a>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <p className="text-xs text-ink-muted">
                    Dibuat {formatDateTime(order.createdAt)}
                  </p>
                  <p className="line-clamp-1 text-xs text-ink-muted">
                    Alamat: {order.shippingAddress}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <p className="text-base font-extrabold text-ink tabular-nums">
                    {formatIdr(order.totalAmount)}
                  </p>
                  <a
                    href={`/orders/${order.id}`}
                    className="rounded-lg border border-brand-green px-3 py-1.5 text-xs font-semibold text-brand-green transition-colors hover:bg-brand-green hover:text-white"
                  >
                    Lihat Detail
                  </a>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function OrderList(props: OrderListProps) {
  return (
    <Providers>
      <OrderListInner {...props} />
    </Providers>
  );
}
