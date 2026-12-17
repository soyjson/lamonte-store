import { describe, expect, it } from "vitest";
import {
  createProductSchema,
  salesReportFilterSchema,
  slugifyProductName,
  stockAdjustmentSchema,
  toSalesReportQuery,
  updateProductPriceSchema,
} from "./admin-schemas";

describe("admin-schemas", () => {
  it("menerima penyesuaian stok positif/negatif yang valid", () => {
    expect(
      stockAdjustmentSchema.safeParse({
        delta: 50,
        reason: "  Restock gudang  ",
      }),
    ).toEqual({
      success: true,
      data: { delta: 50, reason: "Restock gudang" },
    });

    expect(
      stockAdjustmentSchema.safeParse({
        delta: -12,
        reason: "Barang rusak saat inspeksi",
      }).success,
    ).toBe(true);
  });

  it("menolak delta 0, desimal, NaN, melampaui 1_000_000, atau alasan < 3 / > 200 karakter", () => {
    expect(
      stockAdjustmentSchema.safeParse({ delta: 0, reason: "Koreksi" }).success,
    ).toBe(false);
    expect(
      stockAdjustmentSchema.safeParse({ delta: 1.5, reason: "Koreksi" })
        .success,
    ).toBe(false);
    expect(
      stockAdjustmentSchema.safeParse({ delta: Number.NaN, reason: "Koreksi" })
        .success,
    ).toBe(false);
    expect(
      stockAdjustmentSchema.safeParse({
        delta: 1_000_001,
        reason: "Koreksi besar",
      }).success,
    ).toBe(false);
    expect(
      stockAdjustmentSchema.safeParse({
        delta: -1_000_001,
        reason: "Koreksi besar",
      }).success,
    ).toBe(false);
    expect(
      stockAdjustmentSchema.safeParse({ delta: 5, reason: "ok" }).success,
    ).toBe(false);
    expect(
      stockAdjustmentSchema.safeParse({ delta: 5, reason: "a".repeat(201) })
        .success,
    ).toBe(false);
  });

  it("memvalidasi tambah produk & slugifyProductName termasuk menolak tier minQty duplikat", () => {
    expect(slugifyProductName("  Kaos Anak Premium (2026)! ")).toBe(
      "kaos-anak-premium-2026",
    );

    const valid = createProductSchema.safeParse({
      sku: "LMT-NEW-01",
      name: "Kaos Anak Premium",
      slug: "kaos-anak-premium",
      category: "Baju Anak",
      isPackage: false,
      minOrderQty: 1,
      basePrice: 45_000,
      stock: 100,
      tiers: [
        { minQty: 5, unitPrice: 40_000 },
        { minQty: 10, unitPrice: 35_000 },
      ],
    });
    expect(valid.success).toBe(true);

    const dupTier = createProductSchema.safeParse({
      sku: "LMT-NEW-02",
      name: "Kaos Anak",
      slug: "kaos-anak",
      category: "Baju Anak",
      isPackage: false,
      minOrderQty: 1,
      basePrice: 45_000,
      stock: 10,
      tiers: [
        { minQty: 5, unitPrice: 40_000 },
        { minQty: 5, unitPrice: 38_000 },
      ],
    });
    expect(dupTier.success).toBe(false);

    const badSlug = createProductSchema.safeParse({
      sku: "LMT-NEW-03",
      name: "Kaos Anak",
      slug: "kaos anak!",
      category: "Baju Anak",
      isPackage: false,
      minOrderQty: 1,
      basePrice: 45_000,
      stock: 10,
      tiers: [],
    });
    expect(badSlug.success).toBe(false);
  });

  it("memvalidasi perubahan harga dasar & tier grosir", () => {
    expect(
      updateProductPriceSchema.safeParse({
        basePrice: 60_000,
        tiers: [{ minQty: 10, unitPrice: 52_000 }],
      }).success,
    ).toBe(true);

    expect(
      updateProductPriceSchema.safeParse({
        basePrice: 0,
        tiers: [],
      }).success,
    ).toBe(false);

    expect(
      updateProductPriceSchema.safeParse({
        basePrice: 50_000,
        tiers: [{ minQty: 1, unitPrice: 45_000 }],
      }).success,
    ).toBe(false);
  });

  it("memvalidasi filter tanggal laporan penjualan dan menolak rentang terbalik atau tanggal tidak ada", () => {
    const empty = salesReportFilterSchema.safeParse({ from: "", to: "" });
    expect(empty.success).toBe(true);
    if (empty.success) {
      expect(toSalesReportQuery(empty.data)).toEqual({});
    }

    const validRange = salesReportFilterSchema.safeParse({
      from: "2026-12-01",
      to: "2026-12-17",
    });
    expect(validRange.success).toBe(true);
    if (validRange.success) {
      expect(toSalesReportQuery(validRange.data)).toEqual({
        from: "2026-12-01",
        to: "2026-12-17",
      });
    }

    expect(
      salesReportFilterSchema.safeParse({
        from: "2026-12-20",
        to: "2026-12-10",
      }).success,
    ).toBe(false);

    expect(
      salesReportFilterSchema.safeParse({
        from: "2026-02-30",
        to: "2026-03-01",
      }).success,
    ).toBe(false);
  });
});
