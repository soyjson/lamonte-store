// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import MobileDockNav from "./MobileDockNav";
import { __resetCartForTest, addToCart } from "../stores/cart";
import type { Product } from "../types/api";

const sampleProduct: Product = {
  id: 1,
  sku: "LM-01",
  name: "Kaos Anak",
  slug: "kaos-anak",
  category: "kaos",
  isPackage: false,
  minOrderQty: 1,
  basePrice: 30_000,
  stock: 15,
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  tiers: [],
};

describe("MobileDockNav", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartForTest();
  });

  afterEach(() => {
    cleanup();
  });

  it("menampilkan 4 menu dock untuk tamu dengan tautan Akun ke /login dan jumlah keranjang", () => {
    addToCart(sampleProduct, 3);
    render(<MobileDockNav pathname="/products" user={null} />);

    expect(
      screen.getByRole("navigation", { name: "Navigasi seluler" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Beranda" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("link", { name: "Produk" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "Akun" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.getByLabelText("3 barang di keranjang")).toHaveTextContent(
      "3",
    );
  });

  it("membuka panel menu akun tanpa menutup saat Akun diklik lagi, dan menutup saat klik menu dock lain atau Escape", () => {
    render(
      <MobileDockNav
        pathname="/"
        user={{
          id: 2,
          email: "budi@example.com",
          name: "Budi Santoso",
          role: "customer",
        }}
      />,
    );

    const akunButton = screen.getByRole("button", { name: "Akun" });
    expect(screen.queryByRole("dialog", { name: "Menu akun" })).not.toBeInTheDocument();

    fireEvent.click(akunButton);
    expect(screen.getByRole("dialog", { name: "Menu akun" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Tutup menu/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pesanan" })).toHaveAttribute(
      "href",
      "/orders",
    );
    expect(screen.getByRole("button", { name: "Keluar" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Admin/i })).not.toBeInTheDocument();

    // Klik Akun lagi tetap terbuka (tidak menutup)
    fireEvent.click(akunButton);
    expect(screen.getByRole("dialog", { name: "Menu akun" })).toBeInTheDocument();

    // Klik menu dock lain (Beranda) menutup panel akun
    fireEvent.click(screen.getByRole("link", { name: "Beranda" }));
    expect(screen.queryByRole("dialog", { name: "Menu akun" })).not.toBeInTheDocument();

    // Buka lagi dan tutup via Escape (aksesibilitas keyboard)
    fireEvent.click(akunButton);
    expect(screen.getByRole("dialog", { name: "Menu akun" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Menu akun" })).not.toBeInTheDocument();
  });

  it("menampilkan menu Pesanan, Admin, dan Keluar pada menu akun layar penuh untuk admin", () => {
    render(
      <MobileDockNav
        pathname="/admin"
        user={{
          id: 3,
          email: "admin@lamonte.id",
          name: "Admin Lamonte",
          role: "admin",
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Akun" }));
    expect(screen.getByRole("dialog", { name: "Menu akun" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pesanan" })).toHaveAttribute(
      "href",
      "/orders",
    );
    expect(screen.getByRole("link", { name: /Admin/i })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByRole("button", { name: "Keluar" })).toBeInTheDocument();
  });
});
