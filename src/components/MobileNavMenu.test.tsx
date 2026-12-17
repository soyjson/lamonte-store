// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import MobileNavMenu from "./MobileNavMenu";
import { __resetCartForTest } from "../stores/cart";

describe("MobileNavMenu", () => {
  beforeEach(() => {
    window.localStorage.clear();
    __resetCartForTest();
  });

  afterEach(() => {
    cleanup();
  });

  it("membuka menu full-screen saat tombol hamburger diklik dan menutup dengan Escape atau tombol tutup", () => {
    render(<MobileNavMenu pathname="/" user={null} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: "Buka menu navigasi" });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Menu navigasi seluler" });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Semua Produk")).toBeInTheDocument();
    expect(screen.getByText("Masuk ke Akun Lamonte")).toBeInTheDocument();
    expect(screen.queryByText("Pesanan Saya")).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Tutup menu navigasi" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("menampilkan menu Pesanan, Panel Admin, dan tombol Keluar untuk admin", () => {
    render(
      <MobileNavMenu
        pathname="/admin"
        user={{
          id: 3,
          email: "admin@lamonte.id",
          name: "Admin Lamonte",
          role: "admin",
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));

    expect(screen.getByText("Pesanan Saya")).toBeInTheDocument();
    expect(screen.getByText("Panel Admin")).toBeInTheDocument();
    expect(screen.getByText("Admin Lamonte")).toBeInTheDocument();
    expect(screen.getByText("Keluar dari Akun")).toBeInTheDocument();
  });
});
