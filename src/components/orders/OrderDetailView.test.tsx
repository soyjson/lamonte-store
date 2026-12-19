// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import OrderDetailView from "./OrderDetailView";
import type { OrderDetailResponse } from "../../types/api";

const pendingOrderResponse: OrderDetailResponse = {
  data: {
    id: 42,
    orderNumber: "LMT-1797600000000-ABCD1234",
    userId: 7,
    status: "pending_payment",
    subtotal: 150_000,
    discountAmount: 10_000,
    totalAmount: 140_000,
    voucherId: 1,
    affiliateCode: null,
    shippingAddress: "Alamat pengiriman diatur melalui halaman akun",
    createdAt: "2026-12-19T05:00:00.000Z",
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    paidAt: null,
    items: [
      {
        id: 1,
        orderId: 42,
        productId: 10,
        quantity: 3,
        unitPriceSnapshot: 50_000,
        lineTotal: 150_000,
      },
    ],
  },
};

describe("OrderDetailView", () => {
  afterEach(() => {
    cleanup();
  });

  it("menampilkan countdown, tombol Bayar Sekarang, dan Batalkan Pesanan untuk pemilik pesanan", () => {
    render(
      <OrderDetailView
        orderNumber={pendingOrderResponse.data.orderNumber}
        currentUserId={7}
        initialData={pendingOrderResponse}
        initialError={null}
        initialProductMap={{
          10: {
            sku: "LM-010",
            name: "Kaos Anak Katun",
            slug: "kaos-anak-katun",
          },
        }}
      />,
    );

    expect(
      screen.getByText("LMT-1797600000000-ABCD1234"),
    ).toBeInTheDocument();
    expect(screen.getByText("Kaos Anak Katun")).toBeInTheDocument();
    expect(
      screen.getByText(/Selesaikan pembayaran sebelum/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Bayar Sekarang/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Batalkan Pesanan/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Bayar Sekarang/i }));
    expect(screen.getByText("Konfirmasi Pembayaran?")).toBeInTheDocument();
  });

  it("menyembunyikan countdown, tombol Bayar Sekarang, dan Batalkan Pesanan untuk admin yang bukan pemilik pesanan", () => {
    render(
      <OrderDetailView
        orderNumber={pendingOrderResponse.data.orderNumber}
        currentUserId={1}
        initialData={pendingOrderResponse}
        initialError={null}
      />,
    );

    expect(
      screen.getByText("LMT-1797600000000-ABCD1234"),
    ).toBeInTheDocument();
    expect(screen.getByText("Rp140.000")).toBeInTheDocument();
    expect(
      screen.queryByText(/Selesaikan pembayaran sebelum/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Bayar Sekarang/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Batalkan Pesanan/i }),
    ).not.toBeInTheDocument();
  });
});
