import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Providers from "../Providers";
import Alert from "../ui/Alert";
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

const CHECKOUT_FIELDS = [
  "shippingAddress",
  "voucherCode",
  "affiliateCode",
] as const;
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

  const [redirecting, setRedirecting] = useState(false);
  const { remaining, start } = useRetryCountdown();

  useEffect(() => {
    hydrateCart();
  }, []);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      shippingAddress: "",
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
      toast.success(
        `Pesanan ${res.data.orderNumber} berhasil dibuat. Mengalihkan…`,
        { title: "Pesanan dibuat" },
      );
      setRedirecting(true);
      window.location.assign(`/orders/${res.data.id}`);
    },
  });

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
        className="h-44 animate-pulse rounded border border-neutral-200 bg-neutral-100"
      />
    );
  }

  if (items.length === 0) {
    return (
      <section className="rounded-xl border border-neutral-200 bg-white p-10 text-center">
        <h2 className="text-base font-bold text-ink">
          Keranjang masih kosong
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Pilih produk dari katalog terlebih dahulu sebelum melakukan checkout.
        </p>
        <a
          href="/products"
          className="mt-4 inline-block rounded-xl bg-brand-green px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark"
        >
          Jelajahi Produk
        </a>
      </section>
    );
  }

  const locked =
    isSubmitting || checkoutMutation.isPending || redirecting || remaining > 0;
  const inputClass =
    "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm aria-[invalid=true]:border-red-500";

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="space-y-4 lg:col-span-7">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-neutral-900">
            Item Keranjang ({items.length})
          </h2>
          <button
            type="button"
            onClick={() => {
              clearCart();
              toast.info("Keranjang dikosongkan.");
            }}
            className="text-xs font-medium text-red-600 hover:underline"
          >
            Kosongkan Keranjang
          </button>
        </div>

        <ul className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white">
          {items.map((item) => {
            const unitPrice = resolveUnitPrice(item, item.quantity);
            const lineTotal = calculateLineTotal(unitPrice, item.quantity);
            return (
              <li
                key={item.productId}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-neutral-500">
                      {item.sku}
                    </span>
                    {item.isPackage ? (
                      <StatusBadge label="Paket" tone="amber" />
                    ) : null}
                  </div>
                  <a
                    href={`/products/${encodeURIComponent(item.slug)}`}
                    className="block font-medium text-neutral-900 hover:underline"
                  >
                    {item.name}
                  </a>
                  <p className="text-xs text-neutral-500 tabular-nums">
                    {formatIdr(unitPrice)} / unit · Min {item.minOrderQty}, maks{" "}
                    {item.stock}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Kurangi jumlah ${item.name}`}
                      disabled={item.quantity <= item.minOrderQty}
                      onClick={() =>
                        updateCartQuantity(item.productId, item.quantity - 1)
                      }
                      className="h-8 w-8 rounded border border-neutral-300 text-sm hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      aria-label={`Jumlah ${item.name}`}
                      min={item.minOrderQty}
                      max={item.stock}
                      value={item.quantity}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isNaN(raw)) {
                          updateCartQuantity(item.productId, raw);
                        }
                      }}
                      className="w-16 rounded border border-neutral-300 px-2 py-1 text-center text-sm tabular-nums"
                    />
                    <button
                      type="button"
                      aria-label={`Tambah jumlah ${item.name}`}
                      disabled={item.quantity >= item.stock}
                      onClick={() =>
                        updateCartQuantity(item.productId, item.quantity + 1)
                      }
                      className="h-8 w-8 rounded border border-neutral-300 text-sm hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      +
                    </button>
                  </div>

                  <div className="min-w-28 text-right">
                    <p className="text-sm font-semibold text-neutral-900 tabular-nums">
                      {formatIdr(lineTotal)}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        removeFromCart(item.productId);
                        toast.info(`"${item.name}" dihapus dari keranjang.`);
                      }}
                      className="mt-0.5 text-xs text-red-600 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="lg:col-span-5">
        <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-ink">
            Ringkasan &amp; Checkout
          </h2>

          <dl className="space-y-1.5 border-b border-neutral-200 pb-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Estimasi subtotal</dt>
              <dd className="text-base font-extrabold text-brand-green tabular-nums">
                {formatIdr(estimatedSubtotal)}
              </dd>
            </div>
            <p className="text-xs text-ink-muted">
              Diskon voucher dan total akhir dihitung langsung oleh server saat
              pesanan dibuat.
            </p>
          </dl>

          {!isAuthenticated ? (
            <div className="space-y-3">
              <Alert variant="info">
                Silakan masuk terlebih dahulu untuk menyelesaikan checkout. Isi
                keranjangmu tetap tersimpan.
              </Alert>
              <a
                href="/login?redirect=%2Fcart"
                className="block w-full rounded-xl bg-brand-green px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark"
              >
                Masuk untuk Checkout
              </a>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="shippingAddress"
                  className="mb-1 block text-sm font-medium"
                >
                  Alamat Pengiriman
                </label>
                <textarea
                  id="shippingAddress"
                  rows={3}
                  placeholder="Jl. Merdeka No. 10, Kec. Gambir, Jakarta Pusat"
                  aria-invalid={!!errors.shippingAddress}
                  aria-describedby={
                    errors.shippingAddress ? "shippingAddress-error" : undefined
                  }
                  className={inputClass}
                  {...register("shippingAddress")}
                />
                {errors.shippingAddress ? (
                  <p
                    id="shippingAddress-error"
                    className="mt-1 text-xs text-red-600"
                  >
                    {errors.shippingAddress.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="voucherCode"
                  className="mb-1 block text-sm font-medium"
                >
                  Kode Voucher{" "}
                  <span className="font-normal text-neutral-500">
                    (opsional)
                  </span>
                </label>
                <input
                  id="voucherCode"
                  type="text"
                  placeholder="PROMO2026"
                  aria-invalid={!!errors.voucherCode}
                  aria-describedby={
                    errors.voucherCode ? "voucherCode-error" : undefined
                  }
                  className={`${inputClass} uppercase`}
                  {...register("voucherCode")}
                />
                {errors.voucherCode ? (
                  <p
                    id="voucherCode-error"
                    className="mt-1 text-xs text-red-600"
                  >
                    {errors.voucherCode.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="affiliateCode"
                  className="mb-1 block text-sm font-medium"
                >
                  Kode Afiliasi{" "}
                  <span className="font-normal text-neutral-500">
                    (opsional)
                  </span>
                </label>
                <input
                  id="affiliateCode"
                  type="text"
                  placeholder="REF-MITRA"
                  aria-invalid={!!errors.affiliateCode}
                  aria-describedby={
                    errors.affiliateCode ? "affiliateCode-error" : undefined
                  }
                  className={`${inputClass} uppercase`}
                  {...register("affiliateCode")}
                />
                {errors.affiliateCode ? (
                  <p
                    id="affiliateCode-error"
                    className="mt-1 text-xs text-red-600"
                  >
                    {errors.affiliateCode.message}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={locked}
                className="w-full rounded-xl bg-brand-green px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {remaining > 0
                  ? `Tunggu ${remaining} dtk`
                  : isSubmitting || checkoutMutation.isPending || redirecting
                    ? "Membuat Pesanan…"
                    : "Buat Pesanan"}
              </button>
            </form>
          )}
        </div>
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
