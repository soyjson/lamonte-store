import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { $toasts, clearToasts, dismissToast, toast } from "./toast";

describe("toast nanostore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    clearToasts();
  });

  afterEach(() => {
    clearToasts();
    vi.useRealTimers();
  });

  it("menambahkan toast dan otomatis menghapus setelah durasi habis", () => {
    toast.success("Berhasil disimpan", { durationMs: 3000 });
    expect($toasts.get()).toHaveLength(1);
    expect($toasts.get()[0].variant).toBe("success");

    vi.advanceTimersByTime(2999);
    expect($toasts.get()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect($toasts.get()).toHaveLength(0);
  });

  it("mendukung dismiss manual dan membatasi antrean maksimal 5 toast", () => {
    const firstId = toast.info("Pesan 1", { durationMs: 0 });
    for (let i = 2; i <= 6; i += 1) {
      toast.info(`Pesan ${i}`, { durationMs: 0 });
    }

    // Pesan 1 otomatis tergeser saat toast ke-6 masuk
    expect($toasts.get()).toHaveLength(5);
    expect($toasts.get().some((t) => t.id === firstId)).toBe(false);

    const activeId = $toasts.get()[0].id;
    dismissToast(activeId);
    expect($toasts.get()).toHaveLength(4);
  });
});
