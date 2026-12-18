import { describe, expect, it } from "vitest";
import {
  applyReadReceipt,
  buildOrderChatWsUrl,
  classifyWsClose,
  getReconnectDelayMs,
  mergeChatMessages,
  parseWsServerFrame,
  validateOutgoingMessage,
} from "./chat-ws";
import { WS_CLOSE_POLICY_VIOLATION, type ChatMessage } from "../types/api";

const msg1: ChatMessage = {
  id: 1,
  orderId: 5,
  senderId: 2,
  content: "Halo",
  readAt: null,
  createdAt: "2026-12-17T06:00:00.000Z",
};

const msg2: ChatMessage = {
  id: 2,
  orderId: 5,
  senderId: 1,
  content: "Halo juga",
  readAt: null,
  createdAt: "2026-12-17T06:01:00.000Z",
};

describe("chat-ws utilities", () => {
  it("membentuk URL WebSocket ws/wss sesuai protokol halaman dan mendukung override PUBLIC_WS_URL", () => {
    expect(
      buildOrderChatWsUrl(42, { protocol: "http:", host: "localhost:4321" }, ""),
    ).toBe("ws://localhost:4321/ws/orders/42");
    expect(
      buildOrderChatWsUrl(42, { protocol: "https:", host: "shop.lamonte.id" }, ""),
    ).toBe("wss://shop.lamonte.id/ws/orders/42");
    expect(
      buildOrderChatWsUrl(
        42,
        { protocol: "https:", host: "shop.lamonte.id" },
        "https://api.lamonte.id/",
      ),
    ).toBe("wss://api.lamonte.id/ws/orders/42");
    expect(
      buildOrderChatWsUrl(
        42,
        { protocol: "http:", host: "localhost:4321" },
        "wss://ws.lamonte.id",
      ),
    ).toBe("wss://ws.lamonte.id/ws/orders/42");
  });

  it("memvalidasi pesan keluar (trim, kosong, dan batas 1000 karakter)", () => {
    expect(validateOutgoingMessage("   ")).toEqual({
      ok: false,
      error: "Pesan tidak boleh kosong.",
    });
    expect(validateOutgoingMessage("  Halo admin  ")).toEqual({
      ok: true,
      payload: { type: "message", content: "Halo admin" },
    });
    expect(validateOutgoingMessage("a".repeat(1001)).ok).toBe(false);
  });

  it("mem-parse seluruh tipe WsServerFrame valid dan menolak frame rusak", () => {
    expect(
      parseWsServerFrame(
        JSON.stringify({
          type: "connected",
          data: { orderId: 5, userId: 2, role: "customer" },
        }),
      ),
    ).toEqual({
      type: "connected",
      data: { orderId: 5, userId: 2, role: "customer" },
    });

    expect(
      parseWsServerFrame(JSON.stringify({ type: "message", data: msg1 })),
    ).toEqual({ type: "message", data: msg1 });

    expect(
      parseWsServerFrame(
        JSON.stringify({
          type: "read",
          data: { readerId: 1, messageIds: [1, 2] },
        }),
      ),
    ).toEqual({
      type: "read",
      data: { readerId: 1, messageIds: [1, 2] },
    });

    expect(
      parseWsServerFrame(JSON.stringify({ type: "error", message: "Bad frame" })),
    ).toEqual({ type: "error", message: "Bad frame" });

    expect(parseWsServerFrame("{invalid")).toBeNull();
    expect(parseWsServerFrame(JSON.stringify({ type: "unknown" }))).toBeNull();
  });

  it("menggabungkan pesan REST + WS tanpa duplikat, urut id naik, dan mempertahankan readAt", () => {
    const restDesc = [msg2, msg1];
    const msg1Read: ChatMessage = {
      ...msg1,
      readAt: "2026-12-17T06:02:00.000Z",
    };

    const merged = mergeChatMessages(restDesc, [msg1Read]);
    expect(merged.map((m) => m.id)).toEqual([1, 2]);
    expect(merged[0].readAt).toBe("2026-12-17T06:02:00.000Z");

    const afterRead = applyReadReceipt(
      merged,
      [2],
      "2026-12-17T06:03:00.000Z",
    );
    expect(afterRead[1].readAt).toBe("2026-12-17T06:03:00.000Z");
    expect(afterRead[0].readAt).toBe("2026-12-17T06:02:00.000Z");
  });

  it("mengklasifikasikan close code 1008 auth vs terminal error dan menghitung backoff", () => {
    expect(classifyWsClose(1000, "")).toBe("normal");
    expect(classifyWsClose(WS_CLOSE_POLICY_VIOLATION, "Unauthorized")).toBe(
      "auth_redirect",
    );
    expect(classifyWsClose(WS_CLOSE_POLICY_VIOLATION, "Token expired")).toBe(
      "auth_redirect",
    );
    expect(classifyWsClose(WS_CLOSE_POLICY_VIOLATION, "Forbidden")).toBe(
      "terminal_error",
    );
    expect(classifyWsClose(WS_CLOSE_POLICY_VIOLATION, "Forbidden origin")).toBe(
      "terminal_error",
    );
    expect(classifyWsClose(1006, "")).toBe("reconnect");

    expect(getReconnectDelayMs(0)).toBe(1000);
    expect(getReconnectDelayMs(1)).toBe(2000);
    expect(getReconnectDelayMs(4)).toBe(16000);
    expect(getReconnectDelayMs(10)).toBe(16000);
  });
});
