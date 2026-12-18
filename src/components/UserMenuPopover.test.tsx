// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import UserMenuPopover from "./UserMenuPopover";

describe("UserMenuPopover", () => {
  afterEach(() => {
    cleanup();
  });

  it("membuka popover saat diklik, menampilkan menu customer, dan menutup via Escape", () => {
    render(
      <UserMenuPopover
        pathname="/products"
        user={{
          id: 1,
          email: "customer@example.com",
          name: "Budi Santoso",
          role: "customer",
        }}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Budi Santoso" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("menu", { name: "Menu akun" })).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /Pesanan/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: /Keluar/i }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: /Admin/i }),
    ).not.toBeInTheDocument();
    expect(document.documentElement.dataset.headerLocked).toBe("true");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(document.documentElement.dataset.headerLocked).toBeUndefined();
  });

  it("menampilkan menu Admin pada popover untuk pengguna ber-role admin", () => {
    render(
      <UserMenuPopover
        pathname="/admin"
        user={{
          id: 3,
          email: "admin@lamonte.id",
          name: "Admin Lamonte",
          role: "admin",
        }}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Admin Lamonte" }));
    expect(screen.getByRole("menuitem", { name: /Admin/i })).toBeInTheDocument();
  });
});
