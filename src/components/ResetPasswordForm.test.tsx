// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import ResetPasswordForm from "./ResetPasswordForm";
import * as apiModule from "../lib/api";
import { clearToasts } from "../stores/toast";

describe("ResetPasswordForm", () => {
  beforeEach(() => {
    clearToasts();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearToasts();
    cleanup();
  });

  it("mengirim permintaan tautan atur ulang kata sandi ke email saat tanpa token", async () => {
    const apiSpy = vi.spyOn(apiModule, "api").mockResolvedValue({
      data: {
        message:
          "Jika email terdaftar di Lamonte, tautan atur ulang kata sandi telah dikirim ke email kamu.",
      },
    });

    render(<ResetPasswordForm token={null} />);

    const emailInput = screen.getByLabelText("Email terdaftar");
    expect(emailInput).not.toHaveAttribute("placeholder");
    fireEvent.change(emailInput, {
      target: { value: "customer@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));

    await waitFor(() => {
      expect(screen.getByText(/customer@example\.com/i)).toBeInTheDocument();
    });

    expect(apiSpy).toHaveBeenCalledWith(
      "/api/auth/forgot-password",
      expect.objectContaining({ method: "POST" }),
    );
    expect(screen.queryByText(/Ingat kata sandi/i)).not.toBeInTheDocument();
  });

  it("menampilkan form kata sandi baru saat token tersedia dan memvalidasi kecocokan konfirmasi", async () => {
    render(<ResetPasswordForm token="valid.reset-token" />);

    const newPwd = screen.getByLabelText("Kata sandi baru") as HTMLInputElement;
    const confirmPwd = screen.getByLabelText(
      "Konfirmasi kata sandi baru",
    ) as HTMLInputElement;

    fireEvent.click(screen.getByRole("checkbox", { name: "Lihat kata sandi" }));
    expect(newPwd.type).toBe("text");
    expect(confirmPwd.type).toBe("text");

    fireEvent.change(newPwd, { target: { value: "SandiBaru123" } });
    fireEvent.change(confirmPwd, { target: { value: "TidakSama123" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Simpan Kata Sandi Baru" }),
    );

    await waitFor(() => {
      expect(
        screen.getByText("Konfirmasi kata sandi tidak cocok"),
      ).toBeInTheDocument();
    });
  });
});
