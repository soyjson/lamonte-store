import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import type { Product } from "../../types/api";
import { formatIdr } from "../../lib/format";
import {
  calculateLineTotal,
  canPurchaseProduct,
  clampOrderQuantity,
  resolveUnitPrice,
} from "../../lib/pricing";
import {
  $cartHydrated,
  $cartItems,
  addToCart,
  hydrateCart,
} from "../../stores/cart";
import { toast } from "../../stores/toast";
import Alert from "../ui/Alert";
import { Button } from "../ui/button";
import { StatusBadge } from "../ui/StatusBadge";
import PriceTierTable from "./PriceTierTable";

interface ProductDetailPanelProps {
  product: Product;
}

export default function ProductDetailPanel({
  product,
}: ProductDetailPanelProps) {
  const purchasable = canPurchaseProduct(product);
  const initialQty = purchasable ? Math.max(1, product.minOrderQty) : 0;

  const [quantity, setQuantity] = useState<number>(initialQty);
  const [justAdded, setJustAdded] = useState(false);

  const cartHydrated = useStore($cartHydrated);
  const cartItems = useStore($cartItems);

  useEffect(() => {
    hydrateCart();
  }, []);

  const existingInCart = cartHydrated
    ? (cartItems.find((item) => item.productId === product.id)?.quantity ?? 0)
    : 0;

  const effectiveUnitPrice = resolveUnitPrice(
    product,
    quantity > 0 ? quantity : product.minOrderQty,
  );
  const estimatedSubtotal = calculateLineTotal(effectiveUnitPrice, quantity);

  function setClampedQty(next: number) {
    setQuantity(clampOrderQuantity(next, product.minOrderQty, product.stock));
  }

  function handleAddToCart() {
    const result = addToCart(product, quantity);
    if (!result.ok) {
      toast.error(result.error, { title: "Gagal menambah ke keranjang" });
      return;
    }
    setJustAdded(true);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="space-y-6 lg:col-span-7">
        <div className="space-y-3 rounded-xl border border-neutral-200 bg-white p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-ink-muted">
              SKU: {product.sku}
            </span>
            <span className="text-neutral-300">·</span>
            <span className="text-xs font-medium capitalize text-ink-muted">
              {product.category.replace(/-/g, " ")}
            </span>
            {product.isPackage ? (
              <StatusBadge label="Paket Usaha" tone="amber" />
            ) : null}
            {!product.isActive ? (
              <StatusBadge label="Nonaktif" tone="neutral" />
            ) : purchasable ? (
              <StatusBadge label={`Stok tersedia: ${product.stock}`} tone="green" />
            ) : (
              <StatusBadge label="Stok tidak mencukupi" tone="red" />
            )}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-ink">
            {product.name}
          </h1>
          <p className="text-sm text-ink-muted tabular-nums">
            Minimal pembelian: <strong className="text-ink">{product.minOrderQty}</strong> unit
          </p>
        </div>

        <PriceTierTable
          basePrice={product.basePrice}
          minOrderQty={product.minOrderQty}
          tiers={product.tiers}
          selectedQuantity={quantity > 0 ? quantity : product.minOrderQty}
        />
      </section>

      <aside className="lg:col-span-5">
        <div className="space-y-4 rounded-xl border border-neutral-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-ink">Atur Pembelian</h2>

          {!purchasable ? (
            <Alert variant="warning">
              {!product.isActive
                ? "Produk ini sedang tidak aktif dan tidak dapat dipesan."
                : `Stok tersisa (${product.stock}) kurang dari minimal pembelian (${product.minOrderQty}).`}
            </Alert>
          ) : null}

          <div>
            <label
              htmlFor="product-qty"
              className="mb-1 block text-sm font-medium text-neutral-800"
            >
              Jumlah (min {product.minOrderQty}, maks {product.stock})
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                disabled={!purchasable || quantity <= product.minOrderQty}
                onClick={() => setClampedQty(quantity - 1)}
                className="h-11 w-11 rounded-lg border border-neutral-300 text-base font-medium hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-9 sm:text-sm"
              >
                -
              </button>
              <input
                id="product-qty"
                type="number"
                min={product.minOrderQty}
                max={product.stock}
                step={1}
                disabled={!purchasable}
                value={quantity}
                onChange={(e) => {
                  const raw = Number(e.target.value);
                  if (Number.isNaN(raw)) return;
                  setQuantity(raw);
                }}
                onBlur={() => setClampedQty(quantity)}
                className="h-11 w-24 rounded-lg border border-neutral-300 px-3 py-1.5 text-center text-sm tabular-nums disabled:bg-neutral-100 sm:h-9"
              />
              <button
                type="button"
                aria-label="Tambah jumlah"
                disabled={!purchasable || quantity >= product.stock}
                onClick={() => setClampedQty(quantity + 1)}
                className="h-11 w-11 rounded-lg border border-neutral-300 text-base font-medium hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-9 sm:text-sm"
              >
                +
              </button>
            </div>
          </div>

          <dl className="space-y-1.5 border-t border-neutral-200 pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-600">Harga satuan aktif</dt>
              <dd className="font-medium text-neutral-900 tabular-nums">
                {formatIdr(effectiveUnitPrice)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-600">Estimasi subtotal</dt>
              <dd className="text-base font-bold text-neutral-900 tabular-nums">
                {formatIdr(estimatedSubtotal)}
              </dd>
            </div>
          </dl>

          {existingInCart > 0 ? (
            <p className="text-xs text-neutral-600 tabular-nums">
              Sudah ada <strong>{existingInCart}</strong> unit produk ini di
              keranjang.
            </p>
          ) : null}

          <div className="space-y-2.5">
            <Button
              type="button"
              size="lg"
              disabled={!purchasable}
              onClick={handleAddToCart}
              className="w-full"
            >
              Tambah ke Keranjang
            </Button>

            {justAdded ? (
              <Button asChild variant="outline" size="lg" className="w-full">
                <a href="/cart">Lihat Keranjang</a>
              </Button>
            ) : null}
          </div>

          <p className="text-xs text-neutral-500">
            Harga final dan potongan voucher dihitung oleh server saat checkout.
          </p>
        </div>
      </aside>
    </div>
  );
}
