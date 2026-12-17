// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import UserMenuPopover from "./UserMenuPopover";

describe("UserMenuPopover", () => {
  afterEach(() => {
    cleanup();
  });

  it("membuka popover saat diklik, menampilkan menu customer, dan menutup via Escape atau klik di luar", () => {
    render(
      <div>
        <div data-testid="outside">Luar</div>
        <UserMenuPopover
          pathname="/products"
          user={{
            id: 1,
            email: "customer@example.com",
            name: "Budi Santoso",
            role: "customer",
          }}
        />
      </div>,
    );

    const trigger = screen.getByRole("button", { name: "Budi Santoso" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("menu", { name: "Menu akun" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Pesanan" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Keluar" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: /Admin/i })).not.toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByTestId("outside"));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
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
