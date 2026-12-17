import { z } from "zod";
import type {
  CreateProductRequest,
  SalesReportQuery,
  StockAdjustmentRequest,
  UpdateProductPriceRequest,
} from "../types/api";

export const MAX_STOCK_DELTA = 1_000_000;
export const MAX_PRODUCT_PRICE = 1_000_000_000;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const SKU_REGEX = /^[A-Za-z0-9._-]{2,64}$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugifyProductName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150);
}

export const priceTierSchema = z.object({
  minQty: z
    .number({ error: "Minimal qty tier wajib berupa angka" })
    .int({ error: "Minimal qty tier harus bilangan bulat" })
    .min(2, { error: "Minimal qty tier minimal 2" })
    .max(MAX_STOCK_DELTA, {
      error: `Minimal qty maksimal ${MAX_STOCK_DELTA.toLocaleString("id-ID")}`,
    }),
  unitPrice: z
    .number({ error: "Harga tier wajib berupa angka" })
    .int({ error: "Harga tier harus bilangan bulat IDR" })
    .min(1, { error: "Harga tier minimal Rp 1" })
    .max(MAX_PRODUCT_PRICE, { error: "Harga tier terlalu besar" }),
});

const uniqueTiersSchema = z
  .array(priceTierSchema)
  .max(20, { error: "Maksimal 20 tier harga grosir" })
  .refine(
    (tiers) => new Set(tiers.map((t) => t.minQty)).size === tiers.length,
    { error: "Minimal qty pada daftar tier tidak boleh duplikat" },
  );

export const createProductSchema = z.object({
  sku: z
    .string({ error: "SKU wajib diisi" })
    .trim()
    .regex(SKU_REGEX, {
      error: "SKU 2–64 karakter (huruf, angka, ., _, -)",
    }),
  name: z
    .string({ error: "Nama produk wajib diisi" })
    .trim()
    .min(2, { error: "Nama produk minimal 2 karakter" })
    .max(150, { error: "Nama produk maksimal 150 karakter" }),
  slug: z
    .string({ error: "Slug wajib diisi" })
    .trim()
    .toLowerCase()
    .min(2, { error: "Slug minimal 2 karakter" })
    .max(150, { error: "Slug maksimal 150 karakter" })
    .regex(SLUG_REGEX, {
      error: "Slug hanya huruf kecil, angka, dan tanda hubung (-)",
    }),
  category: z
    .string({ error: "Kategori wajib diisi" })
    .trim()
    .min(2, { error: "Kategori minimal 2 karakter" })
    .max(100, { error: "Kategori maksimal 100 karakter" }),
  isPackage: z.boolean(),
  minOrderQty: z
    .number({ error: "Minimal pembelian wajib berupa angka" })
    .int({ error: "Minimal pembelian harus bilangan bulat" })
    .min(1, { error: "Minimal pembelian minimal 1" })
    .max(MAX_STOCK_DELTA, { error: "Minimal pembelian terlalu besar" }),
  basePrice: z
    .number({ error: "Harga dasar wajib berupa angka" })
    .int({ error: "Harga dasar harus bilangan bulat IDR" })
    .min(1, { error: "Harga dasar minimal Rp 1" })
    .max(MAX_PRODUCT_PRICE, { error: "Harga dasar terlalu besar" }),
  stock: z
    .number({ error: "Stok awal wajib berupa angka" })
    .int({ error: "Stok awal harus bilangan bulat" })
    .min(0, { error: "Stok awal tidak boleh negatif" })
    .max(MAX_STOCK_DELTA, { error: "Stok awal terlalu besar" }),
  tiers: uniqueTiersSchema,
}) satisfies z.ZodType<CreateProductRequest>;

export type CreateProductFormValues = z.infer<typeof createProductSchema>;

export const updateProductPriceSchema = z.object({
  basePrice: z
    .number({ error: "Harga dasar wajib berupa angka" })
    .int({ error: "Harga dasar harus bilangan bulat IDR" })
    .min(1, { error: "Harga dasar minimal Rp 1" })
    .max(MAX_PRODUCT_PRICE, { error: "Harga dasar terlalu besar" }),
  tiers: uniqueTiersSchema,
}) satisfies z.ZodType<UpdateProductPriceRequest>;

export type UpdateProductPriceFormValues = z.infer<
  typeof updateProductPriceSchema
>;

export const stockAdjustmentSchema = z.object({
  delta: z
    .number({ error: "Perubahan stok wajib berupa angka" })
    .int({ error: "Perubahan stok harus bilangan bulat" })
    .refine((n) => n !== 0, { error: "Perubahan stok tidak boleh 0" })
    .refine((n) => Math.abs(n) <= MAX_STOCK_DELTA, {
      error: `Perubahan stok maksimal ±${MAX_STOCK_DELTA.toLocaleString("id-ID")}`,
    }),
  reason: z
    .string({ error: "Alasan wajib diisi" })
    .trim()
    .min(3, { error: "Alasan minimal 3 karakter" })
    .max(200, { error: "Alasan maksimal 200 karakter" }),
}) satisfies z.ZodType<StockAdjustmentRequest>;

export type StockAdjustmentFormValues = z.infer<typeof stockAdjustmentSchema>;

function isValidDateString(value: string): boolean {
  if (!DATE_ONLY_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().startsWith(value)
  );
}

export const salesReportFilterSchema = z
  .object({
    from: z
      .string()
      .trim()
      .refine((v) => v === "" || isValidDateString(v), {
        error: "Tanggal awal tidak valid (YYYY-MM-DD)",
      }),
    to: z
      .string()
      .trim()
      .refine((v) => v === "" || isValidDateString(v), {
        error: "Tanggal akhir tidak valid (YYYY-MM-DD)",
      }),
  })
  .refine((data) => !data.from || !data.to || data.from <= data.to, {
    error: "Tanggal awal tidak boleh melebihi tanggal akhir",
    path: ["to"],
  });

export type SalesReportFilterValues = z.infer<typeof salesReportFilterSchema>;

export function toSalesReportQuery(
  values: SalesReportFilterValues,
): SalesReportQuery {
  const query: SalesReportQuery = {};
  const from = values.from.trim();
  const to = values.to.trim();
  if (from) query.from = from;
  if (to) query.to = to;
  return query;
}
