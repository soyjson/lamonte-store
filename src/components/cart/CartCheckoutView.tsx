import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Trash2 } from "lucide-react";
import Providers from "../Providers";
import Alert from "../ui/Alert";
import { Button } from "../ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Checkbox } from "../ui/checkbox";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { QuantityStepper } from "../ui/QuantityStepper";
import { Separator } from "../ui/separator";
import { StatusBadge } from "../ui/StatusBadge";
import { ApiError } from "../../lib/api";
import {
  buildCheckoutPayload,
  checkoutFormSchema,
  type CheckoutFormValues,
} from "../../lib/checkout-schema";
import { formatIdr } from "../../lib/format";
import { orderKeys, submitCheckout } from "../../lib/orders-query";
import { calculateLineTotal, resolveUnitPrice } from "../../lib/pricing";
import { productKeys } from "../../lib/products-query";
import {
  $cartEstimatedSubtotal,
  $cartHydrated,
  $cartItems,
  clearCart,
  hydrateCart,
  removeFromCart,
  updateCartQuantity,
} from "../../stores/cart";
import { toast } from "../../stores/toast";

const CHECKOUT_FIELDS = ["voucherCode", "affiliateCode"] as const;
const DEFAULT_RETRY_SEC = 60;

function useRetryCountdown() {
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (until === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= until) setUntil(null);
    }, 250);
    return () => clearInterval(id);
  }, [until]);

  const remaining =
    until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
  const start = (seconds: number) => {
    const t = Date.now();
    setNow(t);
    setUntil(t + seconds * 1000);
  };
  return { remaining, start };
}

interface CartCheckoutViewProps {
  isAuthenticated: boolean;
}

function CartCheckoutInner({ isAuthenticated }: CartCheckoutViewProps) {
  const hydrated = useStore($cartHydrated);
  const items = useStore($cartItems);
  const estimatedSubtotal = useStore($cartEstimatedSubtotal);
  const queryClient = useQueryClient();

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [redirecting, setRedirecting] = useState(false);
  const { remaining, start } = useRetryCountdown();

  useEffect(() => {
    hydrateCart();
  }, []);

  // Pastikan daftar pilihan hanya memuat productId yang masih ada di keranjang.
  const validSelectedIds = selectedIds.filter((id) =>
    items.some((item) => item.productId === id),
  );
  const selectedSet = new Set(validSelectedIds);
  const selectedCount = validSelectedIds.length;
  const allSelected = items.length > 0 && selectedCount === items.length;
  const someSelected = selectedCount > 0 && !allSelected;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      voucherCode: "",
      affiliateCode: "",
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: submitCheckout,
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: orderKeys.all });
      void queryClient.invalidateQueries({ queryKey: productKeys.all });
      clearCart();
      setSelectedIds([]);
      toast.success(
        `Pesanan ${res.data.orderNumber} berhasil dibuat. Mengalihkan…`,
        { title: "Pesanan dibuat" },
      );
      setRedirecting(true);
      window.location.assign(
        `/orders/${encodeURIComponent(res.data.orderNumber)}`,
      );
    },
  });

  function toggleSelectAll(checked: boolean | "indeterminate") {
    if (checked === true) {
      setSelectedIds(items.map((item) => item.productId));
    } else {
      setSelectedIds([]);
    }
  }

  function toggleItemSelection(
    productId: number,
    checked: boolean | "indeterminate",
  ) {
    setSelectedIds((prev) => {
      const next = new Set(prev.filter((id) => items.some((i) => i.productId === id)));
      if (checked === true) {
        next.add(productId);
      } else {
        next.delete(productId);
      }
      return Array.from(next);
    });
  }

  function handleDeleteSelected() {
    if (selectedCount === 0) return;

    if (allSelected) {
      clearCart();
      setSelectedIds([]);
      toast.info("Keranjang dikosongkan.");
      return;
    }

    for (const productId of validSelectedIds) {
      removeFromCart(productId);
    }
    setSelectedIds([]);
    toast.info(`${selectedCount} produk dihapus dari keranjang.`);
  }

  async function onSubmit(values: CheckoutFormValues) {
    if (items.length === 0) {
      toast.error("Keranjang masih kosong.");
      return;
    }

    const payload = buildCheckoutPayload(values, items);

    try {
      await checkoutMutation.mutateAsync(payload);
    } catch (e) {
      if (!(e instanceof ApiError)) {
        toast.error("Terjadi kesalahan tak terduga saat memproses pesanan.");
        return;
      }

      if (e.status === 401) {
        // authApi sudah mengarahkan ke /login
        return;
      }

      if (e.status === 400) {
        let mapped = false;
        for (const field of CHECKOUT_FIELDS) {
          const msg = e.body.details?.fieldErrors[field]?.[0];
          if (msg) {
            setError(field, { type: "server", message: msg });
            mapped = true;
          }
        }
        const formMsg = e.body.details?.formErrors[0] ?? e.body.error;
        toast.error(
          mapped
            ? "Periksa kembali kolom formulir checkout."
            : formMsg || "Data checkout tidak valid.",
        );
        return;
      }

      if (e.status === 429) {
        const wait = e.retryAfter ?? DEFAULT_RETRY_SEC;
        toast.warning(
          `Terlalu banyak permintaan checkout. Coba lagi dalam ${wait} detik.`,
        );
        start(wait);
        return;
      }

      if (e.status === 409 || e.status === 422) {
        toast.error(
          e.body.error ||
            "Pesanan tidak dapat diproses (stok berubah atau kode voucher tidak valid).",
          { title: "Checkout gagal" },
        );
        return;
      }

      toast.error(
        e.body.error ||
          "Server tidak dapat dihubungi. Coba lagi beberapa saat lagi.",
      );
    }
  }

  if (!hydrated) {
    return (
      <div
        aria-busy="true"
        className="h-44 animate-pulse rounded-xl border border-neutral-200 bg-neutral-100"
      />
    );
  }

  if (items.length === 0) {
    return (
      <Card className="p-10 text-center">
        <h2 className="text-base font-bold text-ink">
          Keranjang masih kosong
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Pilih produk dari katalog terlebih dahulu sebelum melakukan checkout.
        </p>
        <Button asChild size="lg" className="mt-4">
          <a href="/products">Lihat Katalog Produk</a>
        </Button>
      </Card>
    );
  }

  const locked =
    isSubmitting || checkoutMutation.isPending || redirecting || remaining > 0;

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="cart-select-all"
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={toggleSelectAll}
            />
            <Label htmlFor="cart-select-all" className="text-sm font-semibold">
              Pilih Semua ({items.length})
            </Label>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={selectedCount === 0}
            onClick={handleDeleteSelected}
            className="text-red-600 hover:bg-red-50 hover:text-red-700 disabled:text-neutral-400"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>
              {allSelected
                ? "Kosongkan Keranjang"
                : selectedCount > 0
                  ? `Hapus Terpilih (${selectedCount})`
                  : "Hapus"}
            </span>
          </Button>
        </div>

        <Card className="overflow-hidden">
          <ul className="divide-y divide-neutral-200">
            {items.map((item) => {
              const unitPrice = resolveUnitPrice(item, item.quantity);
              const lineTotal = calculateLineTotal(unitPrice, item.quantity);
              const isSelected = selectedSet.has(item.productId);
              const checkboxId = `cart-item-${item.productId}`;

              return (
                <li key={item.productId} className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="pt-0.5">
                      <Checkbox
                        id={checkboxId}
                        aria-label={`Pilih ${item.name}`}
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          toggleItemSelection(item.productId, checked)
                        }
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-ink-muted">
                              {item.sku}
                            </span>
                            {item.isPackage ? (
                              <StatusBadge label="Paket" tone="amber" />
                            ) : null}
                          </div>
                          <a
                            href={`/products/${encodeURIComponent(item.slug)}`}
                            className="block font-semibold text-ink hover:text-brand-green hover:underline"
                          >
                            {item.name}
                          </a>
                          <p className="text-xs text-ink-muted tabular-nums">
                            {formatIdr(unitPrice)} / unit · Min{" "}
                            {item.minOrderQty}, maks {item.stock}
                          </p>
                        </div>

                        <p className="shrink-0 text-right text-sm font-bold text-ink tabular-nums">
                          {formatIdr(lineTotal)}
                        </p>
                      </div>

                      {/* Kanan bawah tepat di bawah harga: tombol hapus (ikon) sejajar stepper qty */}
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Hapus ${item.name}`}
                          title="Hapus produk"
                          onClick={() => {
                            removeFromCart(item.productId);
                            setSelectedIds((prev) =>
                              prev.filter((id) => id !== item.productId),
                            );
                            toast.info(`"${item.name}" dihapus dari keranjang.`);
                          }}
                          className="h-9 w-9 text-red-600 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="size-5" aria-hidden="true" />
                        </Button>

                        <QuantityStepper
                          size="sm"
                          value={item.quantity}
                          min={item.minOrderQty}
                          max={item.stock}
                          onChange={(nextQty) =>
                            updateCartQuantity(item.productId, nextQty)
                          }
                          inputAriaLabel={`Jumlah ${item.name}`}
                          decreaseAriaLabel={`Kurangi jumlah ${item.name}`}
                          increaseAriaLabel={`Tambah jumlah ${item.name}`}
                        />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>

      <aside className="lg:col-span-5">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Ringkasan Belanja</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Estimasi subtotal</dt>
                <dd className="text-base font-extrabold text-brand-green tabular-nums">
                  {formatIdr(estimatedSubtotal)}
                </dd>
              </div>
            </dl>

            <Separator />

            {!isAuthenticated ? (
              <div className="space-y-3">
                <Alert variant="info">
                  Silakan masuk terlebih dahulu untuk menyelesaikan checkout.
                  Isi keranjangmu tetap tersimpan.
                </Alert>
                <Button asChild size="lg" className="w-full">
                  <a href="/login?redirect=%2Fcart">Masuk untuk Checkout</a>
                </Button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="voucherCode">
                    <span>Kode Voucher</span>
                    <span className="font-normal text-ink-muted">
                      (opsional)
                    </span>
                  </Label>
                  <Input
                    id="voucherCode"
                    type="text"
                    placeholder="HEMAT10K"
                    aria-invalid={!!errors.voucherCode}
                    aria-describedby={
                      errors.voucherCode ? "voucherCode-error" : undefined
                    }
                    className="uppercase"
                    {...register("voucherCode")}
                  />
                  {errors.voucherCode ? (
                    <p
                      id="voucherCode-error"
                      className="text-xs font-medium text-red-600"
                    >
                      {errors.voucherCode.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="affiliateCode">
                    <span>Kode Afiliasi</span>
                    <span className="font-normal text-ink-muted">
                      (opsional)
                    </span>
                  </Label>
                  <Input
                    id="affiliateCode"
                    type="text"
                    placeholder="REF-MITRA"
                    aria-invalid={!!errors.affiliateCode}
                    aria-describedby={
                      errors.affiliateCode ? "affiliateCode-error" : undefined
                    }
                    className="uppercase"
                    {...register("affiliateCode")}
                  />
                  {errors.affiliateCode ? (
                    <p
                      id="affiliateCode-error"
                      className="text-xs font-medium text-red-600"
                    >
                      {errors.affiliateCode.message}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={locked}
                  className="w-full"
                >
                  {remaining > 0
                    ? `Tunggu ${remaining} dtk`
                    : isSubmitting || checkoutMutation.isPending || redirecting
                      ? "Memproses Pesanan…"
                      : "Lanjut ke Pembayaran"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

export default function CartCheckoutView(props: CartCheckoutViewProps) {
  return (
    <Providers>
      <CartCheckoutInner {...props} />
    </Providers>
  );
}
