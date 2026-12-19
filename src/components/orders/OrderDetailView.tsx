import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, RefreshCw } from "lucide-react";
import Providers from "../Providers";
import Alert from "../ui/Alert";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import ConfirmDialog from "../ui/ConfirmDialog";
import { Separator } from "../ui/separator";
import { OrderStatusBadge } from "../ui/StatusBadge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import OrderCountdown from "./OrderCountdown";
import { adminKeys } from "../../lib/admin-query";
import { ApiError } from "../../lib/api";
import { formatDateTime, formatIdr } from "../../lib/format";
import {
  cancelOrder,
  orderDetailQueryOptions,
  orderKeys,
  payOrder,
} from "../../lib/orders-query";
import {
  productKeys,
  productLookupQueryOptions,
  type ProductLookupMap,
} from "../../lib/products-query";
import { toast } from "../../stores/toast";
import type { OrderDetailResponse } from "../../types/api";

interface OrderDetailViewProps {
  orderNumber: string;
  currentUserId: number;
  initialData: OrderDetailResponse | null;
  initialError: string | null;
  initialProductMap?: ProductLookupMap;
}

function OrderDetailInner({
  orderNumber,
  currentUserId,
  initialData,
  initialError,
  initialProductMap,
}: OrderDetailViewProps) {
  const queryClient = useQueryClient();
  const [confirmingPay, setConfirmingPay] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const { data, isPending, isFetching, error, refetch } = useQuery({
    ...orderDetailQueryOptions(orderNumber),
    initialData: initialData ?? undefined,
  });

  const payMutation = useMutation({
    mutationFn: () => payOrder(orderNumber),
    onSuccess: (res) => {
      setConfirmingPay(false);
      queryClient.setQueryData(orderKeys.detail(orderNumber), res);
      void queryClient.invalidateQueries({ queryKey: orderKeys.list() });
      void queryClient.invalidateQueries({ queryKey: adminKeys.all });
      toast.success(
        `Pembayaran pesanan ${res.data.orderNumber} berhasil dikonfirmasi.`,
        { title: "Pembayaran berhasil" },
      );
    },
    onError: (e) => {
      setConfirmingPay(false);
      if (e instanceof ApiError) {
        if (e.status === 401) return;
        if (e.status === 409) {
          void refetch();
        }
        toast.error(
          e.body.error || `Gagal memproses pembayaran (${e.status}).`,
          { title: "Pembayaran gagal" },
        );
        return;
      }
      toast.error("Terjadi kesalahan saat memproses pembayaran.");
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelOrder(orderNumber),
    onSuccess: (res) => {
      setConfirmingCancel(false);
      queryClient.setQueryData(orderKeys.detail(orderNumber), res);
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

  useEffect(() => {
    if (error instanceof ApiError && error.status === 403) {
      window.location.replace("/orders");
    }
  }, [error]);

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
    );
  }

  if (isPending || !order) {
    return (
      <div
        aria-busy="true"
        className="h-64 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100"
      />
    );
  }

  // Hanya pemilik pesanan yang dapat melihat & menggunakan fitur pembayaran/pembatalan.
  // Admin non-pemilik hanya melihat detail pesanan secara read-only.
  const isOrderOwner = order.userId === currentUserId;
  const canUsePaymentFeatures =
    isOrderOwner && order.status === "pending_payment";
  const isMutating = payMutation.isPending || cancelMutation.isPending;

  return (
    <div className="space-y-6">
      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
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
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isFetching || isMutating}
              onClick={() => void refetch()}
            >
              <RefreshCw
                className={`size-3.5 ${isFetching ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{isFetching ? "Memperbarui…" : "Segarkan Status"}</span>
            </Button>

            {canUsePaymentFeatures ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => setConfirmingPay(true)}
                >
                  <CreditCard className="size-3.5" aria-hidden="true" />
                  <span>Bayar Sekarang</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => setConfirmingCancel(true)}
                  className="border-red-300 text-red-700 hover:border-red-400 hover:bg-red-50 hover:text-red-800"
                >
                  Batalkan Pesanan
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </Card>

      {canUsePaymentFeatures ? (
        <>
          <ConfirmDialog
            open={confirmingPay}
            title="Konfirmasi Pembayaran?"
            description={
              <p>
                Bayar pesanan{" "}
                <strong className="font-mono">{order.orderNumber}</strong>{" "}
                sebesar{" "}
                <strong className="tabular-nums">
                  {formatIdr(order.totalAmount)}
                </strong>
                ? Status pesanan akan langsung berubah menjadi Lunas.
              </p>
            }
            confirmLabel="Ya, Bayar Sekarang"
            cancelLabel="Kembali"
            isLoading={payMutation.isPending}
            onConfirm={() => payMutation.mutate()}
            onCancel={() => setConfirmingPay(false)}
          />

          <ConfirmDialog
            open={confirmingCancel}
            title="Batalkan Pesanan?"
            description={
              <p>
                Pesanan{" "}
                <strong className="font-mono">{order.orderNumber}</strong> akan
                dibatalkan secara permanen. Stok produk dan kuota voucher akan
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

          <OrderCountdown expiresAt={order.expiresAt} />
        </>
      ) : null}

      <Card className="p-5">
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Alamat Pengiriman
            </h2>
            <p className="mt-1 whitespace-pre-line text-ink">
              {order.shippingAddress}
            </p>
          </div>
          <div className="space-y-2.5">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                Batas Pembayaran
              </h2>
              <p className="mt-0.5 text-ink">
                {formatDateTime(order.expiresAt)}
              </p>
            </div>
            {order.affiliateCode ? (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                  Kode Afiliasi
                </h2>
                <p className="mt-0.5 font-mono text-ink">
                  {order.affiliateCode}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-brand-green-border/70 bg-brand-green-soft/60 px-4 py-3">
          <CardTitle className="text-sm font-bold text-ink">
            Rincian Item ({order.items.length})
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-4">Produk</TableHead>
                <TableHead className="px-4 text-right">Qty</TableHead>
                <TableHead className="px-4 text-right">Harga Satuan</TableHead>
                <TableHead className="px-4 text-right">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items.map((item) => {
                const product = productMap?.[item.productId];
                return (
                  <TableRow key={item.id}>
                    <TableCell className="px-4 py-2.5">
                      {product ? (
                        <div>
                          <a
                            href={`/products/${encodeURIComponent(product.slug)}`}
                            className="font-semibold text-ink hover:text-brand-green hover:underline"
                          >
                            {product.name}
                          </a>
                          <p className="font-mono text-xs text-ink-muted">
                            {product.sku}
                          </p>
                        </div>
                      ) : (
                        <span className="font-mono text-xs text-ink">
                          Product #{item.productId}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right tabular-nums">
                      {item.quantity}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right tabular-nums">
                      {formatIdr(item.unitPriceSnapshot)}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-semibold text-ink tabular-nums">
                      {formatIdr(item.lineTotal)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <dl className="space-y-1.5 border-t border-neutral-200 bg-neutral-50 px-4 py-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="font-medium text-ink tabular-nums">
                {formatIdr(order.subtotal)}
              </dd>
            </div>
            {order.discountAmount > 0 ? (
              <div className="flex justify-between text-brand-green">
                <dt>Diskon Voucher</dt>
                <dd className="font-medium tabular-nums">
                  -{formatIdr(order.discountAmount)}
                </dd>
              </div>
            ) : null}
            <Separator className="my-2" />
            <div className="flex justify-between text-base font-extrabold text-brand-green">
              <dt className="text-ink">Total Bayar</dt>
              <dd className="tabular-nums">{formatIdr(order.totalAmount)}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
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
