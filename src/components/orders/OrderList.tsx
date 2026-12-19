import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import Providers from "../Providers";
import Alert from "../ui/Alert";
import { Button } from "../ui/button";
import { Card } from "../ui/card";
import { OrderStatusBadge } from "../ui/StatusBadge";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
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
        <Tabs
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as StatusFilter)}
          className="w-full sm:w-auto"
        >
          <TabsList
            aria-label="Filter status pesanan"
            className="w-full justify-start overflow-x-auto sm:w-auto"
          >
            {STATUS_FILTERS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="min-h-10 text-xs outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 sm:min-h-9"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isFetching}
          onClick={() => void refetch()}
          className="self-start sm:self-auto"
        >
          <RefreshCw
            className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{isFetching ? "Memperbarui…" : "Muat Ulang"}</span>
        </Button>
      </div>

      {errorMessage ? (
        <Alert
          variant="error"
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <span>{errorMessage}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="shrink-0 border-red-300 bg-white text-red-700 hover:bg-red-50 hover:text-red-800"
          >
            Coba Lagi
          </Button>
        </Alert>
      ) : null}

      {isPending && !data ? (
        <div aria-busy="true" className="space-y-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100"
            />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm font-semibold text-ink">
            {orders.length === 0
              ? "Belum ada pesanan."
              : "Tidak ada pesanan dengan status ini."}
          </p>
          {orders.length === 0 ? (
            <Button asChild size="default" className="mt-4">
              <a href="/products">Lihat Katalog Produk</a>
            </Button>
          ) : null}
        </Card>
      ) : (
        <ul className="space-y-3">
          {filteredOrders.map((order) => (
            <li key={order.id}>
              <Card className="p-5 transition-colors hover:border-brand-green/60 hover:shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/orders/${encodeURIComponent(order.orderNumber)}`}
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
                    <Button asChild variant="outline" size="sm">
                      <a
                        href={`/orders/${encodeURIComponent(order.orderNumber)}`}
                      >
                        Lihat Detail
                      </a>
                    </Button>
                  </div>
                </div>
              </Card>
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
