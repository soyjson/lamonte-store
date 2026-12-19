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

function mockDesktopMatchMedia(matchesDesktop: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: query.includes("1024px") ? matchesDesktop : false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

describe("ProductDetailPanel", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartForTest();
    clearToasts();
    mockDesktopMatchMedia(false);
  });

  afterEach(() => {
    clearToasts();
    cleanup();
  });

  it("memvalidasi input angka saja, menandai badge Diterapkan, dan membuka Drawer pada mobile/tab dengan tautan Lihat Keranjang & Belanja Lagi", () => {
    const successToastSpy = vi.spyOn(toast, "success");
    render(<ProductDetailPanel product={baseProduct} />);

    expect(
      screen.queryByRole("columnheader", { name: "Status" }),
    ).not.toBeInTheDocument();

    const qtyInput = screen.getByLabelText(/^Jumlah/i) as HTMLInputElement;
    expect(qtyInput.type).toBe("text");
    expect(qtyInput.value).toBe("3");
    expect(screen.getByText("Rp150.000")).toBeInTheDocument();

    fireEvent.change(qtyInput, { target: { value: "10abc!@#" } });
    fireEvent.blur(qtyInput);

    expect(qtyInput.value).toBe("10");
    expect(screen.getByText("Rp400.000")).toBeInTheDocument();

    const activeTierRow = document.querySelector('tr[data-active="true"]');
    expect(activeTierRow?.textContent).toContain("10+");
    expect(activeTierRow?.textContent).toContain("Diterapkan");

    fireEvent.click(
      screen.getByRole("button", { name: /Tambah ke Keranjang/i }),
    );

    expect($cartItems.get()).toHaveLength(1);
    expect($cartItems.get()[0].quantity).toBe(10);
    expect(successToastSpy).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("data-slot", "drawer-content");
    expect(screen.getByText("Berhasil ditambahkan")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Lihat Keranjang" }),
    ).toHaveAttribute("href", "/cart");
    expect(
      screen.getByRole("link", { name: "Belanja Lagi" }),
    ).toHaveAttribute("href", "/products");
  });

  it("membuka Sheet pada tampilan laptop/PC (>= 1024px) saat klik Tambah ke Keranjang", () => {
    mockDesktopMatchMedia(true);
    render(<ProductDetailPanel product={baseProduct} />);

    fireEvent.click(
      screen.getByRole("button", { name: /Tambah ke Keranjang/i }),
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("data-slot", "sheet-content");
    expect(screen.getByText("Berhasil ditambahkan")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Lihat Keranjang" }),
    ).toHaveAttribute("href", "/cart");
    expect(
      screen.getByRole("link", { name: "Belanja Lagi" }),
    ).toHaveAttribute("href", "/products");
  });

  it("menambahkan ke keranjang dan lanjut ke pembayaran saat klik Pesan Sekarang", () => {
    const onNavigateToCart = vi.fn();
    render(
      <ProductDetailPanel
        product={baseProduct}
        onNavigateToCart={onNavigateToCart}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Pesan Sekarang" }));

    expect($cartItems.get()).toHaveLength(1);
    expect($cartItems.get()[0].quantity).toBe(3);
    expect(onNavigateToCart).toHaveBeenCalledTimes(1);
  });

  it("menonaktifkan tombol beli jika stok kurang dari minOrderQty", () => {
    render(<ProductDetailPanel product={{ ...baseProduct, stock: 2 }} />);

    expect(
      screen.getByRole("button", { name: /Tambah ke Keranjang/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Pesan Sekarang" }),
    ).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(/kurang dari minimal/i);
  });

  it("menonaktifkan tombol beli jika produk nonaktif", () => {
    render(
      <ProductDetailPanel product={{ ...baseProduct, isActive: false }} />,
    );

    expect(
      screen.getByRole("button", { name: /Tambah ke Keranjang/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Pesan Sekarang" }),
    ).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent(/tidak aktif/i);
  });
});
