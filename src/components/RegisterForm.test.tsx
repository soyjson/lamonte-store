// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import RegisterForm from "./RegisterForm";
import { clearToasts } from "../stores/toast";

describe("RegisterForm", () => {
  beforeEach(() => {
    clearToasts();
  });

  afterEach(() => {
    clearToasts();
    cleanup();
  });

  it("menampilkan tautan Masuk & Google, mengubah visibilitas sandi, dan memvalidasi konfirmasi sandi", async () => {
    render(<RegisterForm redirectTo="/cart" />);

    expect(
      screen.getByRole("link", { name: /Lanjutkan dengan Google/i }),
    ).toHaveAttribute("href", "/api/auth/google?redirect=%2Fcart");
    expect(screen.getByText(/Sudah terdaftar\?/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Masuk" })).toHaveAttribute(
      "href",
      "/login?redirect=%2Fcart",
    );

    const passwordInput = screen.getByLabelText("Kata sandi") as HTMLInputElement;
    const confirmInput = screen.getByLabelText(
      "Konfirmasi kata sandi",
    ) as HTMLInputElement;
    const checkbox = screen.getByRole("checkbox", {
      name: "Lihat kata sandi",
    });

    expect(passwordInput.type).toBe("password");
    expect(confirmInput.type).toBe("password");

    fireEvent.click(checkbox);
    expect(passwordInput.type).toBe("text");
    expect(confirmInput.type).toBe("text");

    fireEvent.change(screen.getByLabelText("Nama lengkap"), {
      target: { value: "Budi Santoso" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "budi@example.com" },
    });
    fireEvent.change(passwordInput, { target: { value: "Password123" } });
    fireEvent.change(confirmInput, { target: { value: "Berbeda123" } });

    fireEvent.click(screen.getByRole("button", { name: "Daftar" }));

    await waitFor(() => {
      expect(
        screen.getByText("Konfirmasi kata sandi tidak cocok"),
      ).toBeInTheDocument();
    });
  });
});
