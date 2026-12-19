// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import LamonaChatWidget from "./LamonaChatWidget";
import * as lamonaQuery from "../lib/lamona-query";

describe("LamonaChatWidget", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    cleanup();
  });

  it("membuka tampilan chat layar penuh di mobile (bukan dialog), mengirim pertanyaan, dan menampilkan rujukan produk", async () => {
    const sendSpy = vi
      .spyOn(lamonaQuery, "sendLamonaMessage")
      .mockResolvedValue({
        data: {
          reply:
            "Kaos Anak Katun tersedia seharga Rp35.000 dengan grosir mulai Rp30.000.",
          mode: "fallback",
          sources: [
            {
              kind: "product",
              title: "Kaos Anak Katun",
              url: "/products/kaos-anak-katun",
              snippet: "Harga dasar Rp35.000",
            },
          ],
        },
      });

    render(<LamonaChatWidget />);

    // Awalnya tampilan chat tertutup
    expect(
      screen.queryByRole("region", { name: "Live Chat Lamona" }),
    ).not.toBeInTheDocument();

    // Klik tombol buka chat kanan bawah
    fireEvent.click(screen.getByRole("button", { name: "Buka chat Lamona" }));
    const chatPanel = screen.getByRole("region", { name: "Live Chat Lamona" });
    expect(chatPanel).toBeInTheDocument();
    expect(chatPanel.className).toContain("fixed inset-0");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Lamona")).toBeInTheDocument();
    expect(screen.getByAltText("Profil Lamona")).toHaveAttribute(
      "src",
      "/favicon.svg",
    );

    // Kirim pertanyaan via input + tombol Kirim
    const input = screen.getByLabelText("Tulis pertanyaan untuk Lamona");
    fireEvent.change(input, { target: { value: "Info harga kaos anak" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Kirim pesan ke Lamona" }),
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Kaos Anak Katun tersedia seharga Rp35\.000/i),
      ).toBeInTheDocument();
    });

    expect(sendSpy).toHaveBeenCalledTimes(1);
    const productLink = screen.getByRole("link", { name: "Kaos Anak Katun" });
    expect(productLink).toHaveAttribute("href", "/products/kaos-anak-katun");
  });

  it("menutup tampilan chat saat tombol kembali mobile atau Escape ditekan", () => {
    render(<LamonaChatWidget />);

    fireEvent.click(screen.getByRole("button", { name: "Buka chat Lamona" }));
    expect(
      screen.getByRole("region", { name: "Live Chat Lamona" }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Kembali dari chat Lamona" }),
    );
    expect(
      screen.queryByRole("region", { name: "Live Chat Lamona" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Buka chat Lamona" }));
    fireEvent.keyDown(window, { key: "Escape" });
    expect(
      screen.queryByRole("region", { name: "Live Chat Lamona" }),
    ).not.toBeInTheDocument();
  });

  it("menampilkan teks Tanya Lamona saat dimuat di mobile lalu menyembunyikannya setelah 5 detik", () => {
    vi.useFakeTimers();
    render(<LamonaChatWidget />);

    const launcher = screen.getByRole("button", { name: "Buka chat Lamona" });
    expect(launcher).toHaveAttribute("data-mobile-label", "visible");
    expect(screen.getByText("Tanya Lamona")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(launcher).toHaveAttribute("data-mobile-label", "visible");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(launcher).toHaveAttribute("data-mobile-label", "hidden");
  });

  it("langsung menyembunyikan teks Tanya Lamona di mobile ketika halaman di-scroll", () => {
    render(<LamonaChatWidget />);

    const launcher = screen.getByRole("button", { name: "Buka chat Lamona" });
    expect(launcher).toHaveAttribute("data-mobile-label", "visible");

    fireEvent.scroll(window);
    expect(launcher).toHaveAttribute("data-mobile-label", "hidden");
  });
});
