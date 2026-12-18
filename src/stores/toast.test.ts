import { afterEach, describe, expect, it, vi } from "vitest";
import { toast as sonnerToast } from "sonner";
import { clearToasts, dismissToast, toast } from "./toast";

describe("toast wrapper (shadcn/ui sonner)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("meneruskan toast.success dengan title, description, duration, dan action link ke sonner", () => {
    const spy = vi.spyOn(sonnerToast, "success").mockReturnValue("toast-1");

    const id = toast.success("Berhasil disimpan", {
      title: "Tersimpan",
      durationMs: 3000,
      link: { href: "/cart", label: "Lihat Keranjang" },
    });

    expect(id).toBe("toast-1");
    expect(spy).toHaveBeenCalledTimes(1);
    const [title, opts] = spy.mock.calls[0];
    expect(title).toBe("Tersimpan");
    expect(opts).toMatchObject({
      description: "Berhasil disimpan",
      duration: 3000,
    });
    expect(opts?.action).toBeDefined();
  });

  it("meneruskan pesan langsung tanpa title, duration Infinity saat 0, serta dismiss/clear", () => {
    const infoSpy = vi.spyOn(sonnerToast, "info").mockReturnValue("toast-2");
    const dismissSpy = vi.spyOn(sonnerToast, "dismiss").mockImplementation(() => "toast-2");

    toast.info("Info penting", { durationMs: 0 });
    expect(infoSpy).toHaveBeenCalledWith("Info penting", {
      duration: Infinity,
      action: undefined,
    });

    dismissToast("toast-2");
    expect(dismissSpy).toHaveBeenCalledWith("toast-2");

    clearToasts();
    expect(dismissSpy).toHaveBeenLastCalledWith();
  });
});
