import { endpoints } from "./endpoints";
import {
  WS_CLOSE_POLICY_VIOLATION,
  type ChatMessage,
  type UserRole,
  type WsClientMessage,
  type WsServerFrame,
} from "../types/api";

export const MAX_CHAT_CONTENT_LENGTH = 1000;
export const MAX_WS_RECONNECT_ATTEMPTS = 5;

const VALID_ROLES = new Set<UserRole>(["customer", "reseller", "admin"]);

/**
 * Membentuk URL WebSocket untuk room chat order.
 * Jika `PUBLIC_WS_URL` diset (mis. di produksi Vercel karena serverless tidak memproksi WS),
 * gunakan host tersebut; selain itu fallback ke same-origin (`ws:` / `wss:`).
 */
export function buildOrderChatWsUrl(
  orderId: number,
  loc: Pick<Location, "protocol" | "host"> = window.location,
  configuredBase: string | undefined = import.meta.env.PUBLIC_WS_URL,
): string {
  const path = endpoints.orders.chatWsPath(orderId);
  const rawBase = configuredBase?.trim();
  if (rawBase) {
    const normalized = rawBase
      .replace(/^https:\/\//i, "wss://")
      .replace(/^http:\/\//i, "ws://")
      .replace(/\/+$/, "");
    return `${normalized}${path}`;
  }
  const protocol = loc.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${loc.host}${path}`;
}

/** Validasi dan sanitasi pesan chat keluar (trim, 1–1000 karakter). */
export function validateOutgoingMessage(
  raw: string,
): { ok: true; payload: WsClientMessage } | { ok: false; error: string } {
  const content = raw.trim();
  if (content.length === 0) {
    return { ok: false, error: "Pesan tidak boleh kosong." };
  }
  if (content.length > MAX_CHAT_CONTENT_LENGTH) {
    return {
      ok: false,
      error: `Pesan maksimal ${MAX_CHAT_CONTENT_LENGTH} karakter.`,
    };
  }
  return { ok: true, payload: { type: "message", content } };
}

function isChatMessage(raw: unknown): raw is ChatMessage {
  if (!raw || typeof raw !== "object") return false;
  const m = raw as Record<string, unknown>;
  return (
    typeof m.id === "number" &&
    typeof m.orderId === "number" &&
    typeof m.senderId === "number" &&
    typeof m.content === "string" &&
    (typeof m.readAt === "string" || m.readAt === null) &&
    typeof m.createdAt === "string"
  );
}

/** Parse frame teks dari server secara aman dengan validasi bentuk data. */
export function parseWsServerFrame(raw: unknown): WsServerFrame | null {
  if (typeof raw !== "string") return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;

  const frame = parsed as Record<string, unknown>;
  switch (frame.type) {
    case "connected": {
      const data = frame.data as Record<string, unknown> | undefined;
      if (
        !data ||
        typeof data.orderId !== "number" ||
        typeof data.userId !== "number" ||
        typeof data.role !== "string" ||
        !VALID_ROLES.has(data.role as UserRole)
      ) {
        return null;
      }
      return {
        type: "connected",
        data: {
          orderId: data.orderId,
          userId: data.userId,
          role: data.role as UserRole,
        },
      };
    }
    case "message": {
      if (!isChatMessage(frame.data)) return null;
      return { type: "message", data: frame.data };
    }
    case "read": {
      const data = frame.data as Record<string, unknown> | undefined;
      if (
        !data ||
        typeof data.readerId !== "number" ||
        !Array.isArray(data.messageIds) ||
        !data.messageIds.every((id) => typeof id === "number")
      ) {
        return null;
      }
      return {
        type: "read",
        data: {
          readerId: data.readerId,
          messageIds: data.messageIds as number[],
        },
      };
    }
    case "error": {
      if (typeof frame.message !== "string") return null;
      return { type: "error", message: frame.message };
    }
    default:
      return null;
  }
}

/**
 * Menggabungkan pesan dari REST (id menurun) dan WebSocket (live),
 * menghapus duplikat berdasarkan `id` (mempertahankan `readAt` non-null),
 * lalu mengurutkan kronologis menaik (lama → baru).
 */
export function mergeChatMessages(
  existing: readonly ChatMessage[],
  incoming: readonly ChatMessage[],
): ChatMessage[] {
  const byId = new Map<number, ChatMessage>();

  for (const msg of existing) {
    byId.set(msg.id, msg);
  }
  for (const msg of incoming) {
    const prev = byId.get(msg.id);
    if (!prev) {
      byId.set(msg.id, msg);
    } else {
      byId.set(msg.id, {
        ...prev,
        ...msg,
        readAt: msg.readAt ?? prev.readAt,
      });
    }
  }

  return [...byId.values()].sort((a, b) => a.id - b.id);
}

/** Menerapkan event `read` dari WebSocket ke daftar pesan lokal. */
export function applyReadReceipt(
  messages: readonly ChatMessage[],
  messageIds: readonly number[],
  readAtIso: string = new Date().toISOString(),
): ChatMessage[] {
  if (messageIds.length === 0) return [...messages];
  const idSet = new Set(messageIds);
  let changed = false;

  const next = messages.map((msg) => {
    if (idSet.has(msg.id) && msg.readAt === null) {
      changed = true;
      return { ...msg, readAt: readAtIso };
    }
    return msg;
  });

  return changed ? next : [...messages];
}

/**
 * Menentukan aksi saat WebSocket ditutup.
 * Close code 1008 dengan alasan auth ("Unauthorized" / "Token expired" / kosong) -> redirect login.
 * Close code 1008 dengan alasan lain (mis. "Forbidden", "Order not found") -> stop tanpa loop redirect.
 */
export function classifyWsClose(
  code: number,
  reason: string,
): "normal" | "auth_redirect" | "terminal_error" | "reconnect" {
  if (code === 1000) return "normal";
  if (code === WS_CLOSE_POLICY_VIOLATION) {
    const normalized = reason.trim().toLowerCase();
    if (
      normalized === "" ||
      normalized.includes("unauthorized") ||
      normalized.includes("token expired")
    ) {
      return "auth_redirect";
    }
    return "terminal_error";
  }
  return "reconnect";
}

/** Hitung jeda reconnect exponential backoff (1s, 2s, 4s, 8s, 16s). */
export function getReconnectDelayMs(attempt: number): number {
  const clamped = Math.max(0, Math.min(attempt, MAX_WS_RECONNECT_ATTEMPTS));
  return Math.min(16_000, 1000 * 2 ** clamped);
}
