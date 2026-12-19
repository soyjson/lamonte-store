import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatIdr, getOrderStatusMeta } from "./format";

describe("format utilities", () => {
  it("memformat integer IDR tanpa spasi setelah Rp dengan pemisah ribuan Indonesia", () => {
    expect(formatIdr(0)).toBe("Rp0");
    expect(formatIdr(125000)).toBe("Rp125.000");
    expect(formatIdr(1500000)).toBe("Rp1.500.000");
    expect(formatIdr(-25000)).toBe("-Rp25.000");
    expect(formatIdr(Number.NaN)).toBe("Rp0");
  });

  it("menangani tanggal valid dan tidak valid dengan aman", () => {
    expect(formatDateTime(null)).toBe("-");
    expect(formatDateTime("bukan-tanggal")).toBe("-");
    expect(formatDateTime("2026-12-17T03:00:00.000Z")).not.toBe("-");
    expect(formatDate("2026-12-17T03:00:00.000Z")).not.toBe("-");
    expect(formatDate(undefined)).toBe("-");
  });

  it("mengembalikan label dan tone untuk seluruh status order", () => {
    expect(getOrderStatusMeta("pending_payment")).toEqual({
      label: "Menunggu Pembayaran",
      tone: "amber",
    });
    expect(getOrderStatusMeta("paid")).toEqual({
      label: "Lunas",
      tone: "green",
    });
    expect(getOrderStatusMeta("expired")).toEqual({
      label: "Kedaluwarsa",
      tone: "neutral",
    });
    expect(getOrderStatusMeta("cancelled")).toEqual({
      label: "Dibatalkan",
      tone: "red",
    });
  });
});
