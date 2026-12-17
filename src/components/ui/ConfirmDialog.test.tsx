// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ConfirmDialog from "./ConfirmDialog";

describe("ConfirmDialog", () => {
  afterEach(() => {
    cleanup();
  });

  it("tidak merender apa pun saat open=false dan merender dialog saat open=true", () => {
    const { rerender } = render(
      <ConfirmDialog
        open={false}
        title="Batalkan Pesanan?"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(
      <ConfirmDialog
        open={true}
        title="Batalkan Pesanan?"
        description="Tindakan ini tidak dapat dibatalkan."
        confirmLabel="Ya, Batalkan"
        cancelLabel="Kembali"
        variant="danger"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Batalkan Pesanan?")).toBeInTheDocument();
    expect(
      screen.getByText("Tindakan ini tidak dapat dibatalkan."),
    ).toBeInTheDocument();
  });

  it("memanggil onConfirm, onCancel saat klik tombol atau tombol Escape", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmDialog
        open={true}
        title="Konfirmasi"
        confirmLabel="Lanjut"
        cancelLabel="Tutup"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Lanjut" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("menonaktifkan tombol dan menahan Escape saat isLoading=true", () => {
    const onCancel = vi.fn();

    render(
      <ConfirmDialog
        open={true}
        title="Konfirmasi"
        isLoading={true}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole("button", { name: "Batal" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Memproses…" })).toBeDisabled();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).not.toHaveBeenCalled();
  });
});
