import { describe, expect, it } from "vitest";
import {
  DEFAULT_ACCOUNT_SHIPPING_ADDRESS,
  buildCheckoutPayload,
  checkoutFormSchema,
} from "./checkout-schema";

describe("checkout-schema", () => {
  it("menerima form valid dengan atau tanpa kode voucher dan afiliasi", () => {
    expect(
      checkoutFormSchema.safeParse({
        voucherCode: "hemat_2026",
        affiliateCode: "MITRA01",
      }).success,
    ).toBe(true);

    expect(
      checkoutFormSchema.safeParse({
        voucherCode: "",
        affiliateCode: "",
      }).success,
    ).toBe(true);
  });

  it("menolak format kode voucher atau afiliasi yang tidak valid", () => {
    expect(
      checkoutFormSchema.safeParse({
        voucherCode: "AB",
        affiliateCode: "",
      }).success,
    ).toBe(false);

    expect(
      checkoutFormSchema.safeParse({
        voucherCode: "DISKON 50%",
        affiliateCode: "",
      }).success,
    ).toBe(false);

    expect(
      checkoutFormSchema.safeParse({
        voucherCode: "",
        affiliateCode: "A!",
      }).success,
    ).toBe(false);
  });

  it("menormalisasi voucher & afiliasi ke UPPERCASE, mengisi alamat default bila belum diatur, dan tidak pernah mengirim unitPrice", () => {
    const withOptional = buildCheckoutPayload(
      {
        voucherCode: "  promo_10  ",
        affiliateCode: "  aff-01 ",
      },
      [
        {
          productId: 7,
          quantity: 5,
          // @ts-expect-error memastikan properti ekstra seperti unitPrice dibuang
          unitPrice: 999,
        },
      ],
      "  Jl. Asia Afrika No. 8  ",
    );

    expect(withOptional).toEqual({
      shippingAddress: "Jl. Asia Afrika No. 8",
      items: [{ productId: 7, quantity: 5 }],
      voucherCode: "PROMO_10",
      affiliateCode: "AFF-01",
    });
    expect("unitPrice" in withOptional.items[0]).toBe(false);

    const withoutOptional = buildCheckoutPayload(
      {
        voucherCode: "   ",
        affiliateCode: "",
      },
      [{ productId: 3, quantity: 2 }],
    );

    expect(withoutOptional).toEqual({
      shippingAddress: DEFAULT_ACCOUNT_SHIPPING_ADDRESS,
      items: [{ productId: 3, quantity: 2 }],
    });
    expect("voucherCode" in withoutOptional).toBe(false);
    expect("affiliateCode" in withoutOptional).toBe(false);
  });
});
