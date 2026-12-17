import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Providers from "../Providers";
import Alert from "../ui/Alert";
import ConfirmDialog from "../ui/ConfirmDialog";
import { OrderStatusBadge } from "../ui/StatusBadge";
import OrderCountdown from "./OrderCountdown";
import { adminKeys } from "../../lib/admin-query";
import { ApiError } from "../../lib/api";
import { formatDateTime, formatIdr } from "../../lib/format";
import {
  cancelOrder,
  orderDetailQueryOptions,
  orderKeys,
} from "../../lib/orders-query";
import {
  productKeys,
  productLookupQueryOptions,
  type ProductLookupMap,
} from "../../lib/products-query";
import { toast } from "../../stores/toast";
import type { OrderDetailResponse } from "../../types/api";

interface OrderDetailViewProps {
  orderId: number;
  initialData: OrderDetailResponse | null;
  initialError: string | null;
  initialProductMap?: ProductLookupMap;
}

function OrderDetailInner({
  orderId,
  initialData,
  initialError,
  initialProductMap,
}: OrderDetailViewProps) {
  const queryClient = useQueryClient();
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const { data, isPending, isFetching, error, refetch } = useQuery({
    ...orderDetailQueryOptions(orderId),
    initialData: initialData ?? undefined,
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(orderId),
    onSuccess: (res) => {
      setConfirmingCancel(false);
      queryClient.setQueryData(orderKeys.detail(orderId), res);
      void queryClient.invalidateQueries({ queryKey: orderKeys.list() });
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
      void queryClient.invalidateQueries({ queryKey: adminKeys.products() });
      toast.success(
        `Pesanan ${res.data.orderNumber} berhasil dibatalkan. Stok telah dikembalikan.`,
        { title: "Pesanan dibatalkan" },
      );
    },
    onError: (e) => {
      setConfirmingCancel(false);
      if (e instanceof ApiError) {
        if (e.status === 401) return;
        if (e.status === 409) {
          void refetch();
        }
        toast.error(
          e.body.error || `Gagal membatalkan pesanan (${e.status}).`,
          { title: "Pembatalan gagal" },
        );
        return;
      }
      toast.error("Terjadi kesalahan saat membatalkan pesanan.");
    },
  });

  const { data: productMap } = useQuery({
    ...productLookupQueryOptions(),
    initialData:
      initialProductMap && Object.keys(initialProductMap).length > 0
        ? initialProductMap
        : undefined,
  });

  const order = data?.data ?? null;

  const errorMessage =
    error instanceof ApiError
      ? error.message || `Gagal memuat detail pesanan (${error.status}).`
      : error
        ? "Gagal memuat detail pesanan."
        : !order && initialError
          ? initialError
          : null;

  if (errorMessage && !order) {
    return (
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
    );
  }

  if (isPending || !order) {
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded border border-neutral-200 bg-neutral-100"
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-mono text-xl font-extrabold text-ink">
              {order.orderNumber}
            </h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="text-xs text-ink-muted">
            Dibuat {formatDateTime(order.createdAt)}
            {order.paidAt ? ` · Dibayar ${formatDateTime(order.paidAt)}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isFetching || cancelMutation.isPending}
            onClick={() => void refetch()}
            className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-neutral-50 disabled:opacity-50"
          >
            {isFetching ? "Memperbarui…" : "Segarkan Status"}
          </button>

          {order.status === "pending_payment" ? (
            <button
              type="button"
              disabled={cancelMutation.isPending}
              onClick={() => setConfirmingCancel(true)}
              className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Batalkan Pesanan
            </button>
          ) : null}
        </div>
      </section>

      <ConfirmDialog
        open={confirmingCancel}
        title="Batalkan Pesanan?"
        description={
          <p>
            Pesanan <strong className="font-mono">{order.orderNumber}</strong>{" "}
            akan dibatalkan secara permanen. Stok produk dan kuota voucher akan
            dikembalikan.
          </p>
        }
        confirmLabel="Ya, Batalkan Pesanan"
        cancelLabel="Kembali"
        variant="danger"
        isLoading={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate()}
        onCancel={() => setConfirmingCancel(false)}
      />

      {order.status === "pending_payment" ? (
        <OrderCountdown expiresAt={order.expiresAt} />
      ) : null}

      <section className="grid gap-4 rounded-xl border border-neutral-200 bg-white p-5 text-sm sm:grid-cols-2">
        <div>
          <h2 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
            Alamat Pengiriman
          </h2>
          <p className="mt-1 whitespace-pre-line text-neutral-900">
            {order.shippingAddress}
          </p>
        </div>
        <div className="space-y-2">
          <div>
            <h2 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Batas Pembayaran
            </h2>
            <p className="mt-0.5 text-neutral-900">
              {formatDateTime(order.expiresAt)}
            </p>
          </div>
          {order.affiliateCode ? (
            <div>
              <h2 className="text-xs font-medium uppercase tracking-wide text-neutral-500">
                Kode Afiliasi
              </h2>
              <p className="mt-0.5 font-mono text-neutral-900">
                {order.affiliateCode}
              </p>
            </div>
          ) : null}
        </div>
      </section>

      <section className="overflow-x-auto rounded-xl border border-neutral-200 bg-white">
        <div className="border-b border-brand-green-border/70 bg-brand-green-soft/60 px-4 py-3">
          <h2 className="text-sm font-bold text-ink">
            Rincian Item ({order.items.length})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-xs text-neutral-500">
              <th className="px-4 py-2 font-medium">Produk</th>
              <th className="px-4 py-2 text-right font-medium">Qty</th>
              <th className="px-4 py-2 text-right font-medium">
                Harga Satuan
              </th>
              <th className="px-4 py-2 text-right font-medium">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {order.items.map((item) => {
              const product = productMap?.[item.productId];
              return (
                <tr key={item.id}>
                  <td className="px-4 py-2.5">
                    {product ? (
                      <div>
                        <a
                          href={`/products/${encodeURIComponent(product.slug)}`}
                          className="font-medium text-neutral-900 hover:underline"
                        >
                          {product.name}
                        </a>
                        <p className="font-mono text-xs text-neutral-500">
                          {product.sku}
                        </p>
                      </div>
                    ) : (
                      <span className="font-mono text-xs text-neutral-800">
                        Product #{item.productId}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="px-4 py-2.5 text-right tabular-nums">
                    {formatIdr(item.unitPriceSnapshot)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                    {formatIdr(item.lineTotal)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <dl className="space-y-1.5 border-t border-neutral-200 bg-neutral-50 px-4 py-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-neutral-600">Subtotal</dt>
            <dd className="tabular-nums">{formatIdr(order.subtotal)}</dd>
          </div>
          {order.discountAmount > 0 ? (
            <div className="flex justify-between text-emerald-700">
              <dt>Diskon Voucher</dt>
              <dd className="tabular-nums">
                -{formatIdr(order.discountAmount)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-neutral-200 pt-2 text-base font-extrabold text-brand-green">
            <dt className="text-ink">Total Bayar</dt>
            <dd className="tabular-nums">{formatIdr(order.totalAmount)}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

export default function OrderDetailView(props: OrderDetailViewProps) {
  return (
    <Providers>
      <OrderDetailInner {...props} />
    </Providers>
  );
}
