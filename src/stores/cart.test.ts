// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  $cartEstimatedSubtotal,
  $cartItemCount,
  $cartItems,
  $cartTotalQuantity,
  CART_STORAGE_KEY,
  __resetCartForTest,
  addToCart,
  clearCart,
  hydrateCart,
  removeFromCart,
  updateCartQuantity,
} from "./cart";

const productA = {
  id: 1,
  sku: "LM-001",
  name: "Kaos Anak Basic",
  slug: "kaos-anak-basic",
  isPackage: false,
  minOrderQty: 2,
  stock: 10,
  basePrice: 30_000,
  isActive: true,
  tiers: [{ minQty: 5, unitPrice: 25_000 }],
};

describe("cart nanostore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartForTest();
  });

  it("menolak qty di bawah minOrderQty atau melebihi stok", () => {
    const low = addToCart(productA, 1);
    expect(low.ok).toBe(false);

    const over = addToCart(productA, 11);
    expect(over.ok).toBe(false);

    const inactive = addToCart({ ...productA, isActive: false }, 2);
    expect(inactive.ok).toBe(false);
  });

  it("menambah, menggabung qty, menghitung tier subtotal, dan menyimpan ke localStorage", () => {
    const first = addToCart(productA, 3);
    expect(first.ok).toBe(true);
    expect($cartTotalQuantity.get()).toBe(3);
    expect($cartItemCount.get()).toBe(1);
    expect($cartEstimatedSubtotal.get()).toBe(90_000);

    // Tambah 2 lagi -> total 5, masuk tier Rp 25.000
    const second = addToCart(productA, 2);
    expect(second.ok).toBe(true);
    expect($cartTotalQuantity.get()).toBe(5);
    expect($cartEstimatedSubtotal.get()).toBe(125_000);

    // Simulasikan reload: reset memori lalu hydrate dari localStorage
    __resetCartForTest();
    hydrateCart();
    expect($cartItems.get()).toHaveLength(1);
    expect($cartItems.get()[0].quantity).toBe(5);
  });

  it("mengubah qty (clamped), menghapus item, dan membersihkan keranjang", () => {
    addToCart(productA, 3);

    const updated = updateCartQuantity(productA.id, 99);
    expect(updated.ok).toBe(true);
    expect($cartTotalQuantity.get()).toBe(10); // clamped ke stok

    removeFromCart(productA.id);
    expect($cartItems.get()).toHaveLength(0);

    addToCart(productA, 2);
    clearCart();
    expect($cartItems.get()).toHaveLength(0);
  });

  it("tahan terhadap JSON rusak atau versi lama di localStorage", () => {
    window.localStorage.setItem(CART_STORAGE_KEY, "{broken json");
    hydrateCart();
    expect($cartItems.get()).toEqual([]);

    __resetCartForTest();
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({ version: 99, items: [] }),
    );
    hydrateCart();
    expect($cartItems.get()).toEqual([]);
  });
});
