import type { Product } from "../../types/api";
import { formatIdr } from "../../lib/format";
import { canPurchaseProduct, getLowestUnitPrice } from "../../lib/pricing";
import { StatusBadge } from "../ui/StatusBadge";

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const lowestPrice = getLowestUnitPrice(product);
  const hasWholesaleDiscount = lowestPrice < product.basePrice;
  const purchasable = canPurchaseProduct(product);
  const href = `/products/${encodeURIComponent(product.slug)}`;

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-xl border border-neutral-200 bg-white transition-all hover:border-brand-green/60 hover:shadow-sm">
      <div>
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 ${
            product.isPackage
              ? "border-brand-yellow-border bg-brand-yellow-soft"
              : "border-brand-green-border/60 bg-brand-green-soft/60"
          }`}
        >
          <span className="font-mono text-xs font-medium text-ink-muted">
            {product.sku}
          </span>
          <div className="flex items-center gap-1.5">
            {product.isPackage ? (
              <StatusBadge label="Paket Usaha" tone="amber" />
            ) : null}
            {!product.isActive ? (
              <StatusBadge label="Nonaktif" tone="neutral" />
            ) : purchasable ? (
              <StatusBadge label={`Stok ${product.stock}`} tone="green" />
            ) : (
              <StatusBadge label="Stok Habis" tone="red" />
            )}
          </div>
        </div>

        <div className="space-y-1.5 p-4">
          <p className="text-xs font-medium capitalize text-ink-muted">
            {product.category.replace(/-/g, " ")}
          </p>
          <h2 className="line-clamp-2 text-base font-bold leading-snug text-ink">
            <a href={href} className="hover:text-brand-green">
              {product.name}
            </a>
          </h2>
        </div>
      </div>

      <div className="space-y-3 border-t border-neutral-100 p-4">
        <div>
          <p className="text-lg font-extrabold text-ink tabular-nums">
            {formatIdr(product.basePrice)}
          </p>
          {hasWholesaleDiscount ? (
            <p className="mt-0.5 inline-flex rounded bg-brand-green-soft px-2 py-0.5 text-xs font-semibold text-brand-green tabular-nums">
              Grosir mulai {formatIdr(lowestPrice)}
            </p>
          ) : null}
          <p className="mt-1.5 text-xs text-ink-muted tabular-nums">
            Minimal pembelian: <strong className="text-ink">{product.minOrderQty}</strong>
          </p>
        </div>

        <a
          href={href}
          className="block w-full rounded-lg bg-brand-green px-3 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark"
        >
          Lihat Detail
        </a>
      </div>
    </article>
  );
}
