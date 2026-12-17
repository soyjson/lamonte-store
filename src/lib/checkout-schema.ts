import { z } from "zod";
import type { CheckoutItem, CheckoutRequest } from "../types/api";

export const VOUCHER_CODE_REGEX = /^[A-Za-z0-9_-]{3,32}$/;

export const checkoutFormSchema = z.object({
  shippingAddress: z
    .string({ error: "Alamat pengiriman wajib diisi" })
    .trim()
    .min(5, { error: "Alamat pengiriman minimal 5 karakter" })
    .max(500, { error: "Alamat pengiriman maksimal 500 karakter" }),
  voucherCode: z
    .string()
    .trim()
    .refine((val) => val === "" || VOUCHER_CODE_REGEX.test(val), {
      error: "Kode voucher 3–32 karakter (huruf, angka, _ atau -)",
    }),
  affiliateCode: z
    .string()
    .trim()
    .refine((val) => val === "" || VOUCHER_CODE_REGEX.test(val), {
      error: "Kode afiliasi 3–32 karakter (huruf, angka, _ atau -)",
    }),
});

export type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

/**
 * Membentuk payload CheckoutRequest yang valid untuk POST /api/orders/checkout.
 * Invarian: TIDAK pernah menyertakan `unitPrice` (harga dihitung otoritatif oleh server).
 */
export function buildCheckoutPayload(
  values: CheckoutFormValues,
  items: ReadonlyArray<{ productId: number; quantity: number }>,
): CheckoutRequest {
  const sanitizedItems: CheckoutItem[] = items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
  }));

  const normalizedVoucher = values.voucherCode.trim().toUpperCase();
  const normalizedAffiliate = values.affiliateCode.trim().toUpperCase();

  const payload: CheckoutRequest = {
    shippingAddress: values.shippingAddress.trim(),
    items: sanitizedItems,
  };

  if (normalizedVoucher) {
    payload.voucherCode = normalizedVoucher;
  }
  if (normalizedAffiliate) {
    payload.affiliateCode = normalizedAffiliate;
  }

  return payload;
}
