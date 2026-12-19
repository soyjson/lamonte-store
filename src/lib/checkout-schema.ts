import { z } from "zod";
import type { CheckoutItem, CheckoutRequest } from "../types/api";

export const VOUCHER_CODE_REGEX = /^[A-Za-z0-9_-]{3,32}$/;

/** Alamat default sementara hingga fitur pengelolaan alamat di halaman Akun tersedia. */
export const DEFAULT_ACCOUNT_SHIPPING_ADDRESS =
  "Alamat pengiriman diatur melalui halaman akun";

export const checkoutFormSchema = z.object({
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
  shippingAddress: string = DEFAULT_ACCOUNT_SHIPPING_ADDRESS,
): CheckoutRequest {
  const sanitizedItems: CheckoutItem[] = items.map((item) => ({
    productId: item.productId,
    quantity: item.quantity,
  }));

  const normalizedVoucher = values.voucherCode.trim().toUpperCase();
  const normalizedAffiliate = values.affiliateCode.trim().toUpperCase();
  const normalizedAddress =
    shippingAddress.trim() || DEFAULT_ACCOUNT_SHIPPING_ADDRESS;

  const payload: CheckoutRequest = {
    shippingAddress: normalizedAddress,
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
