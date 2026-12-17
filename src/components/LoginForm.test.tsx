// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import LoginForm from "./LoginForm";
import { $toasts, clearToasts } from "../stores/toast";

describe("LoginForm", () => {
  beforeEach(() => {
    clearToasts();
  });

  afterEach(() => {
    clearToasts();
    cleanup();
  });

  it("mengubah visibilitas kata sandi melalui checkbox di bawah input kata sandi", () => {
    render(<LoginForm redirectTo="/" />);

    const passwordInput = screen.getByLabelText("Kata sandi") as HTMLInputElement;
    const checkbox = screen.getByRole("checkbox", {
      name: "Lihat kata sandi",
    }) as HTMLInputElement;

    expect(passwordInput.type).toBe("password");
    expect(checkbox.checked).toBe(false);

    fireEvent.click(checkbox);
    expect(passwordInput.type).toBe("text");
    expect(checkbox.checked).toBe(true);

    fireEvent.click(checkbox);
    expect(passwordInput.type).toBe("password");
    expect(checkbox.checked).toBe(false);
  });

  it("mengarahkan tombol Lanjutkan dengan Google ke BFF OAuth dan menampilkan toast saat oauthError ada", () => {
    render(<LoginForm redirectTo="/orders" oauthError="not_configured" />);

    const googleLink = screen.getByRole("link", {
      name: /Lanjutkan dengan Google/i,
    });
    expect(googleLink).toHaveAttribute(
      "href",
      "/api/auth/google?redirect=%2Forders",
    );

    const toasts = $toasts.get();
    expect(toasts).toHaveLength(1);
    expect(toasts[0].variant).toBe("error");
    expect(toasts[0].message).toContain("GOOGLE_CLIENT_ID");
  });
});
