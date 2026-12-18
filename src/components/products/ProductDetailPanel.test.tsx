// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ProductDetailPanel from "./ProductDetailPanel";
import { $cartItems, __resetCartForTest } from "../../stores/cart";
import { clearToasts, toast } from "../../stores/toast";
import type { Product } from "../../types/api";

const baseProduct: Product = {
  id: 10,
  sku: "LM-PKT-01",
  name: "Paket Usaha Baju Anak",
  slug: "paket-usaha-baju-anak",
  category: "Paket Usaha",
  isPackage: true,
  minOrderQty: 3,
  basePrice: 50_000,
  stock: 20,
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  tiers: [
    { minQty: 5, unitPrice: 45_000 },
    { minQty: 10, unitPrice: 40_000 },
  ],
};

describe("ProductDetailPanel", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartForTest();
    clearToasts();
  });

  afterEach(() => {
    clearToasts();
    cleanup();
  });

  it("memulai qty dari minOrderQty, memperbarui highlight tier, dan memunculkan tombol Lihat Keranjang tanpa toast", () => {
    const successToastSpy = vi.spyOn(toast, "success");
    render(<ProductDetailPanel product={baseProduct} />);

    const qtyInput = screen.getByLabelText(/^Jumlah/i) as HTMLInputElement;
    expect(qtyInput.value).toBe("3");
    expect(screen.getByText("Rp 150.000")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Lihat Keranjang" }),
    ).not.toBeInTheDocument();

    // Ubah qty menjadi 10 agar masuk tier Rp 40.000
    fireEvent.change(qtyInput, { target: { value: "10" } });
    fireEvent.blur(qtyInput);

    expect(qtyInput.value).toBe("10");
    expect(screen.getByText("Rp 400.000")).toBeInTheDocument();

    const activeTierRow = document.querySelector('tr[data-active="true"]');
    expect(activeTierRow?.textContent).toContain("10+");

    fireEvent.click(
      screen.getByRole("button", { name: /Tambah ke Keranjang/i }),
    );

    expect($cartItems.get()).toHaveLength(1);
    expect($cartItems.get()[0].quantity).toBe(10);
    expect(successToastSpy).not.toHaveBeenCalled();

    const viewCartLink = screen.getByRole("link", { name: "Lihat Keranjang" });
    expect(viewCartLink).toHaveAttribute("href", "/cart");
  });

  it("menonaktifkan tombol beli jika stok kurang dari minOrderQty", () => {
    render(<ProductDetailPanel product={{ ...baseProduct, stock: 2 }} />);

    const submitButton = screen.getByRole("button", {
      name: /Tambah ke Keranjang/i,
    });
    expect(submitButton).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(/kurang dari minimal/i);
  });

  it("menonaktifkan tombol beli jika produk nonaktif", () => {
    render(<ProductDetailPanel product={{ ...baseProduct, isActive: false }} />);

    expect(
      screen.getByRole("button", { name: /Tambah ke Keranjang/i }),
    ).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(/tidak aktif/i);
  });
});
