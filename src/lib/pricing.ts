import type { PriceTier, Product } from "../types/api";

export type PriceableProduct = Pick<
  Product,
  "basePrice" | "tiers" | "minOrderQty" | "stock" | "isActive"
>;

/** Mengembalikan tier aktif (minQty tertinggi yang <= quantity), atau null jika masih di harga dasar. */
export function getActiveTier(
  tiers: readonly PriceTier[],
  quantity: number,
): PriceTier | null {
  if (!Number.isFinite(quantity) || quantity <= 0 || tiers.length === 0) {
    return null;
  }
  const qty = Math.floor(quantity);
  let matched: PriceTier | null = null;
  for (const tier of tiers) {
    if (tier.minQty <= qty && (!matched || tier.minQty > matched.minQty)) {
      matched = tier;
    }
  }
  return matched;
}

/**
 * Estimasi harga satuan efektif berdasarkan basePrice dan daftar price tiers.
 * Catatan: hanya untuk pratinjau UI; harga otoritatif tetap dihitung backend saat checkout.
 */
export function resolveUnitPrice(
  product: Pick<Product, "basePrice" | "tiers">,
  quantity: number,
): number {
  const tier = getActiveTier(product.tiers, quantity);
  return tier ? tier.unitPrice : product.basePrice;
}

/** Harga satuan termurah yang tersedia pada produk (membandingkan basePrice dengan semua tier). */
export function getLowestUnitPrice(
  product: Pick<Product, "basePrice" | "tiers">,
): number {
  let lowest = product.basePrice;
  for (const tier of product.tiers) {
    if (tier.unitPrice < lowest) {
      lowest = tier.unitPrice;
    }
  }
  return lowest;
}

/** Estimasi subtotal per baris (integer IDR). */
export function calculateLineTotal(unitPrice: number, quantity: number): number {
  if (!Number.isFinite(unitPrice) || !Number.isFinite(quantity) || quantity <= 0) {
    return 0;
  }
  return Math.trunc(unitPrice) * Math.floor(quantity);
}

/** True jika produk aktif dan stok mencukupi minimal pembelian. */
export function canPurchaseProduct(
  product: Pick<Product, "isActive" | "stock" | "minOrderQty">,
): boolean {
  return product.isActive && product.stock >= Math.max(1, product.minOrderQty);
}

/** Membatasi input kuantitas ke rentang integer [minOrderQty, stock]. */
export function clampOrderQuantity(
  quantity: number,
  minOrderQty: number,
  stock: number,
): number {
  const min = Math.max(1, Math.floor(minOrderQty));
  const max = Math.max(0, Math.floor(stock));
  if (max < min) return 0;
  if (!Number.isFinite(quantity)) return min;
  const intQty = Math.floor(quantity);
  return Math.min(max, Math.max(min, intQty));
}
