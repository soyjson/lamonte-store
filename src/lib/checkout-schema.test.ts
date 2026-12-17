import { describe, expect, it } from "vitest";
import { buildCheckoutPayload, checkoutFormSchema } from "./checkout-schema";

describe("checkout-schema", () => {
  it("menerima form valid dan menolak alamat terlalu pendek atau terlalu panjang", () => {
    const valid = checkoutFormSchema.safeParse({
      shippingAddress: "Jl. Sudirman No. 12, Jakarta",
      voucherCode: "hemat_2026",
      affiliateCode: "MITRA01",
    });
    expect(valid.success).toBe(true);

    const tooShort = checkoutFormSchema.safeParse({
      shippingAddress: "Jl 1",
      voucherCode: "",
      affiliateCode: "",
    });
    expect(tooShort.success).toBe(false);

    const tooLong = checkoutFormSchema.safeParse({
      shippingAddress: "A".repeat(501),
      voucherCode: "",
      affiliateCode: "",
    });
    expect(tooLong.success).toBe(false);
  });

  it("memvalidasi format kode voucher hanya saat diisi", () => {
    expect(
      checkoutFormSchema.safeParse({
        shippingAddress: "Jl. Merdeka No. 10, Bandung",
        voucherCode: "",
        affiliateCode: "",
      }).success,
    ).toBe(true);

    expect(
      checkoutFormSchema.safeParse({
        shippingAddress: "Jl. Merdeka No. 10, Bandung",
        voucherCode: "AB",
        affiliateCode: "",
      }).success,
    ).toBe(false);

    expect(
      checkoutFormSchema.safeParse({
        shippingAddress: "Jl. Merdeka No. 10, Bandung",
        voucherCode: "DISKON 50%",
        affiliateCode: "",
      }).success,
    ).toBe(false);

    expect(
      checkoutFormSchema.safeParse({
        shippingAddress: "Jl. Merdeka No. 10, Bandung",
        voucherCode: "",
        affiliateCode: "A!",
      }).success,
    ).toBe(false);
  });

  it("menormalisasi voucher & afiliasi ke UPPERCASE, menghapus field kosong, dan tidak pernah mengirim unitPrice", () => {
    const withOptional = buildCheckoutPayload(
      {
        shippingAddress: "  Jl. Asia Afrika No. 8  ",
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
        shippingAddress: "Jl. Diponegoro No. 1",
        voucherCode: "   ",
        affiliateCode: "",
      },
      [{ productId: 3, quantity: 2 }],
    );

    expect(withoutOptional).toEqual({
      shippingAddress: "Jl. Diponegoro No. 1",
      items: [{ productId: 3, quantity: 2 }],
    });
    expect("voucherCode" in withoutOptional).toBe(false);
    expect("affiliateCode" in withoutOptional).toBe(false);
  });
});
