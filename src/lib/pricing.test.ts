import { describe, expect, it } from "vitest";
import {
  calculateLineTotal,
  canPurchaseProduct,
  clampOrderQuantity,
  getActiveTier,
  getLowestUnitPrice,
  resolveUnitPrice,
} from "./pricing";

const sampleProduct = {
  basePrice: 50_000,
  minOrderQty: 2,
  stock: 25,
  isActive: true,
  tiers: [
    { minQty: 5, unitPrice: 45_000 },
    { minQty: 20, unitPrice: 38_000 },
    { minQty: 10, unitPrice: 42_000 }, // sengaja tidak urut untuk uji ketahanan
  ],
};

describe("pricing utilities", () => {
  it("memilih tier tertinggi yang minQty <= quantity dan fallback ke basePrice", () => {
    expect(getActiveTier(sampleProduct.tiers, 1)).toBeNull();
    expect(resolveUnitPrice(sampleProduct, 4)).toBe(50_000);
    expect(resolveUnitPrice(sampleProduct, 5)).toBe(45_000);
    expect(resolveUnitPrice(sampleProduct, 12)).toBe(42_000);
    expect(resolveUnitPrice(sampleProduct, 20)).toBe(38_000);
  });

  it("menemukan harga satuan terendah", () => {
    expect(getLowestUnitPrice(sampleProduct)).toBe(38_000);
    expect(getLowestUnitPrice({ basePrice: 20_000, tiers: [] })).toBe(20_000);
  });

  it("menghitung line total dengan aman terhadap input non-positif", () => {
    expect(calculateLineTotal(42_000, 10)).toBe(420_000);
    expect(calculateLineTotal(42_000, 0)).toBe(0);
    expect(calculateLineTotal(42_000, -3)).toBe(0);
  });

  it("memeriksa kelayakan beli dan membatasi rentang kuantitas", () => {
    expect(canPurchaseProduct(sampleProduct)).toBe(true);
    expect(canPurchaseProduct({ ...sampleProduct, isActive: false })).toBe(false);
    expect(canPurchaseProduct({ ...sampleProduct, stock: 1 })).toBe(false);

    expect(clampOrderQuantity(1, 2, 25)).toBe(2);
    expect(clampOrderQuantity(100, 2, 25)).toBe(25);
    expect(clampOrderQuantity(5, 2, 1)).toBe(0);
    expect(clampOrderQuantity(Number.NaN, 2, 25)).toBe(2);
  });
});
