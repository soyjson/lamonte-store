// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import LoginForm from "./LoginForm";
import { clearToasts, toast } from "../stores/toast";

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
    });

    expect(passwordInput.type).toBe("password");
    expect(checkbox).not.toBeChecked();

    fireEvent.click(checkbox);
    expect(passwordInput.type).toBe("text");
    expect(checkbox).toBeChecked();

    fireEvent.click(checkbox);
    expect(passwordInput.type).toBe("password");
    expect(checkbox).not.toBeChecked();
  });

  it("mengarahkan tombol Lanjutkan dengan Google ke BFF OAuth dan menampilkan toast saat oauthError ada", () => {
    const errorSpy = vi.spyOn(toast, "error");
    render(<LoginForm redirectTo="/orders" oauthError="not_configured" />);

    const googleLink = screen.getByRole("link", {
      name: /Lanjutkan dengan Google/i,
    });
    expect(googleLink).toHaveAttribute(
      "href",
      "/api/auth/google?redirect=%2Forders",
    );

    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy.mock.calls[0][0]).toContain("GOOGLE_CLIENT_ID");

    expect(
      screen.getByRole("link", { name: "Lupa kata sandi" }),
    ).toHaveAttribute("href", "/reset-password");
    expect(screen.getByText(/Belum memiliki akun\?/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Daftar" })).toHaveAttribute(
      "href",
      "/register?redirect=%2Forders",
    );
  });
});
