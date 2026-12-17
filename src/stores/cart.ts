import { atom, computed } from "nanostores";
import type { PriceTier, Product } from "../types/api";
import {
  calculateLineTotal,
  canPurchaseProduct,
  clampOrderQuantity,
  resolveUnitPrice,
} from "../lib/pricing";

export const CART_STORAGE_KEY = "lamonte_cart_v1";

export interface CartItem {
  productId: number;
  sku: string;
  name: string;
  slug: string;
  isPackage: boolean;
  minOrderQty: number;
  stock: number;
  basePrice: number;
  tiers: PriceTier[];
  quantity: number;
}

export type CartActionResult =
  | { ok: true; item: CartItem }
  | { ok: false; error: string };

interface PersistedCartV1 {
  version: 1;
  items: CartItem[];
}

export const $cartItems = atom<CartItem[]>([]);
export const $cartHydrated = atom<boolean>(false);

/** Total seluruh kuantitas unit di keranjang. */
export const $cartTotalQuantity = computed($cartItems, (items) =>
  items.reduce((sum, item) => sum + item.quantity, 0),
);

/** Jumlah jenis produk unik di keranjang. */
export const $cartItemCount = computed($cartItems, (items) => items.length);

/** Estimasi subtotal seluruh keranjang (IDR integer; harga final tetap dari backend). */
export const $cartEstimatedSubtotal = computed($cartItems, (items) =>
  items.reduce((sum, item) => {
    const unitPrice = resolveUnitPrice(item, item.quantity);
    return sum + calculateLineTotal(unitPrice, item.quantity);
  }, 0),
);

function isValidCartItem(raw: unknown): raw is CartItem {
  if (!raw || typeof raw !== "object") return false;
  const c = raw as Record<string, unknown>;
  return (
    typeof c.productId === "number" &&
    Number.isInteger(c.productId) &&
    c.productId > 0 &&
    typeof c.sku === "string" &&
    typeof c.name === "string" &&
    typeof c.slug === "string" &&
    typeof c.isPackage === "boolean" &&
    typeof c.minOrderQty === "number" &&
    c.minOrderQty >= 1 &&
    typeof c.stock === "number" &&
    c.stock >= 0 &&
    typeof c.basePrice === "number" &&
    c.basePrice >= 0 &&
    Array.isArray(c.tiers) &&
    typeof c.quantity === "number" &&
    Number.isInteger(c.quantity) &&
    c.quantity >= 1
  );
}

function saveCartToStorage(items: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const payload: PersistedCartV1 = { version: 1, items };
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    /* Abaikan error kuota/storage terbatas di mode privat browser. */
  }
}

function readCartFromStorage(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      (parsed as { version?: unknown }).version !== 1 ||
      !Array.isArray((parsed as { items?: unknown }).items)
    ) {
      return [];
    }
    return (parsed as PersistedCartV1).items.filter(isValidCartItem);
  } catch {
    return [];
  }
}

/** Muat keranjang dari localStorage sekali di klien (SSR-safe tanpa hydration mismatch). */
export function hydrateCart(): void {
  if (typeof window === "undefined") return;
  if ($cartHydrated.get()) return;
  $cartItems.set(readCartFromStorage());
  $cartHydrated.set(true);
}

function commitCart(items: CartItem[]) {
  $cartItems.set(items);
  saveCartToStorage(items);
}

export function addToCart(
  product: Pick<
    Product,
    | "id"
    | "sku"
    | "name"
    | "slug"
    | "isPackage"
    | "minOrderQty"
    | "stock"
    | "basePrice"
    | "tiers"
    | "isActive"
  >,
  quantity: number,
): CartActionResult {
  if (!canPurchaseProduct(product)) {
    return {
      ok: false,
      error: "Produk tidak aktif atau stok belum mencukupi minimal pembelian.",
    };
  }
  if (!Number.isInteger(quantity) || quantity < 1) {
    return { ok: false, error: "Jumlah pembelian harus bilangan bulat positif." };
  }

  const current = $cartItems.get();
  const existingIndex = current.findIndex((i) => i.productId === product.id);
  const existingQty = existingIndex >= 0 ? current[existingIndex].quantity : 0;
  const desiredQty = existingQty + quantity;

  if (desiredQty < product.minOrderQty) {
    return {
      ok: false,
      error: `Minimal pembelian untuk produk ini adalah ${product.minOrderQty}.`,
    };
  }
  if (desiredQty > product.stock) {
    return {
      ok: false,
      error: `Stok tidak mencukupi (tersisa ${product.stock}, di keranjang ${existingQty}).`,
    };
  }

  const nextItem: CartItem = {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    slug: product.slug,
    isPackage: product.isPackage,
    minOrderQty: product.minOrderQty,
    stock: product.stock,
    basePrice: product.basePrice,
    tiers: product.tiers,
    quantity: desiredQty,
  };

  const nextItems =
    existingIndex >= 0
      ? current.map((item, idx) => (idx === existingIndex ? nextItem : item))
      : [...current, nextItem];

  commitCart(nextItems);
  return { ok: true, item: nextItem };
}

export function updateCartQuantity(
  productId: number,
  quantity: number,
): CartActionResult {
  const current = $cartItems.get();
  const target = current.find((i) => i.productId === productId);
  if (!target) {
    return { ok: false, error: "Produk tidak ditemukan di keranjang." };
  }
  const clamped = clampOrderQuantity(quantity, target.minOrderQty, target.stock);
  if (clamped === 0) {
    return { ok: false, error: "Stok produk tidak mencukupi minimal pembelian." };
  }
  const updated: CartItem = { ...target, quantity: clamped };
  commitCart(
    current.map((item) => (item.productId === productId ? updated : item)),
  );
  return { ok: true, item: updated };
}

export function removeFromCart(productId: number): void {
  commitCart($cartItems.get().filter((item) => item.productId !== productId));
}

export function clearCart(): void {
  commitCart([]);
}

/** Reset state in-memory + hydrated flag khusus keperluan unit test. */
export function __resetCartForTest(): void {
  $cartItems.set([]);
  $cartHydrated.set(false);
}
