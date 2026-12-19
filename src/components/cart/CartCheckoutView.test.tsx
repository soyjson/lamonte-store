// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import CartCheckoutView from "./CartCheckoutView";
import { $cartItems, __resetCartForTest, addToCart } from "../../stores/cart";
import { clearToasts } from "../../stores/toast";
import type { Product } from "../../types/api";

const productA: Product = {
  id: 1,
  sku: "LM-001",
  name: "Kaos Anak Polos",
  slug: "kaos-anak-polos",
  category: "kaos",
  isPackage: false,
  minOrderQty: 1,
  basePrice: 35_000,
  stock: 20,
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  tiers: [],
};

const productB: Product = {
  id: 2,
  sku: "LM-002",
  name: "Setelan Anak Katun",
  slug: "setelan-anak-katun",
  category: "setelan",
  isPackage: true,
  minOrderQty: 2,
  basePrice: 55_000,
  stock: 15,
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  tiers: [],
};

describe("CartCheckoutView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartForTest();
    clearToasts();
  });

  afterEach(() => {
    clearToasts();
    cleanup();
  });

  it("menampilkan form checkout tanpa textarea alamat, tombol hapus ikon per item, dan checkbox hapus terpilih", () => {
    addToCart(productA, 2);
    addToCart(productB, 3);

    render(<CartCheckoutView isAuthenticated={true} />);

    // Judul ringkasan, tanpa deskripsi server & textarea alamat, dan tombol Lanjut ke Pembayaran
    expect(screen.getByText("Ringkasan Belanja")).toBeInTheDocument();
    expect(
      screen.queryByText(/Diskon voucher dan total akhir dihitung/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/Alamat Pengiriman/i),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Kode Voucher/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Kode Afiliasi/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Lanjut ke Pembayaran" }),
    ).toBeInTheDocument();

    // Tombol hapus ikon per produk tersedia
    expect(
      screen.getByRole("button", { name: "Hapus Kaos Anak Polos" }),
    ).toBeInTheDocument();

    // Pilih 1 produk lewat checkbox lalu hapus terpilih
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Pilih Kaos Anak Polos" }),
    );
    const deleteSelectedBtn = screen.getByRole("button", {
      name: "Hapus Terpilih (1)",
    });
    expect(deleteSelectedBtn).toBeEnabled();
    fireEvent.click(deleteSelectedBtn);

    expect($cartItems.get()).toHaveLength(1);
    expect($cartItems.get()[0].productId).toBe(2);
  });

  it("mengosongkan seluruh keranjang ketika checkbox Pilih Semua dicentang", () => {
    addToCart(productA, 1);
    addToCart(productB, 2);

    render(<CartCheckoutView isAuthenticated={true} />);

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Pilih Semua (2)" }),
    );

    const clearAllBtn = screen.getByRole("button", {
      name: "Kosongkan Keranjang",
    });
    expect(clearAllBtn).toBeEnabled();
    fireEvent.click(clearAllBtn);

    expect($cartItems.get()).toHaveLength(0);
    expect(screen.getByText("Keranjang masih kosong")).toBeInTheDocument();
  });
});
