import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Alert from "../ui/Alert";
import { StatusBadge } from "../ui/StatusBadge";
import { ApiError } from "../../lib/api";
import { redirectToLogin } from "../../lib/auth-api";
import { fetchOrderMessages, markOrderMessagesRead } from "../../lib/chat-query";
import {
  MAX_CHAT_CONTENT_LENGTH,
  MAX_WS_RECONNECT_ATTEMPTS,
  applyReadReceipt,
  buildOrderChatWsUrl,
  classifyWsClose,
  getReconnectDelayMs,
  mergeChatMessages,
  parseWsServerFrame,
  validateOutgoingMessage,
} from "../../lib/chat-ws";
import { formatDateTime } from "../../lib/format";
import { toast } from "../../stores/toast";
import type { ChatMessage } from "../../types/api";

type ConnectionStatus = "connecting" | "connected" | "disconnected";

interface OrderChatPanelProps {
  orderId: number;
  currentUserId: number;
}

const CONNECTION_META: Record<
  ConnectionStatus,
  { label: string; tone: "amber" | "green" | "red" }
> = {
  connecting: { label: "Menyambungkan…", tone: "amber" },
  connected: { label: "Terhubung", tone: "green" },
  disconnected: { label: "Terputus", tone: "red" },
};

export default function OrderChatPanel({
  orderId,
  currentUserId,
}: OrderChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [restError, setRestError] = useState<string | null>(null);

  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [reconnectSignal, setReconnectSignal] = useState(0);

  const [draft, setDraft] = useState("");

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollToBottomRef = useRef(true);
  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;

  const markUnreadIfVisible = useCallback(
    async (list: readonly ChatMessage[]) => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      const hasUnreadFromOther = list.some(
        (m) => m.senderId !== currentUserId && m.readAt === null,
      );
      if (!hasUnreadFromOther) return;
      try {
        await markOrderMessagesRead(orderId);
        const nowIso = new Date().toISOString();
        setMessages((prev) =>
          prev.map((m) =>
            m.senderId !== currentUserId && m.readAt === null
              ? { ...m, readAt: nowIso }
              : m,
          ),
        );
      } catch {
        /* Gagal mark-read tidak mengganggu tampilan chat; akan dicoba lagi saat event berikutnya. */
      }
    },
    [currentUserId, orderId],
  );

  // Muat halaman pesan terbaru via REST saat pertama dibuka atau disinkronkan ulang.
  const loadLatestMessages = useCallback(
    async (signal?: AbortSignal) => {
      setRestError(null);
      try {
        const res = await fetchOrderMessages(orderId, {}, signal);
        shouldScrollToBottomRef.current = true;
        setMessages((prev) => mergeChatMessages(prev, res.data));
        setHasMore((prevHasMore) =>
          messagesRef.current.length === 0 ? res.meta.hasMore : prevHasMore,
        );
        setNextCursor((prevCursor) =>
          prevCursor === null ? res.meta.nextCursor : prevCursor,
        );
        void markUnreadIfVisible(res.data);
      } catch (e) {
        if (signal?.aborted) return;
        if (e instanceof ApiError && e.status === 401) return;
        setRestError(
          e instanceof ApiError
            ? e.message || `Gagal memuat riwayat chat (${e.status}).`
            : "Gagal memuat riwayat chat.",
        );
      } finally {
        if (!signal?.aborted) setLoadingInitial(false);
      }
    },
    [markUnreadIfVisible, orderId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadLatestMessages(controller.signal);
    return () => controller.abort();
  }, [loadLatestMessages]);

  // Tandai pesan terbaca saat pengguna kembali ke tab browser.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void markUnreadIfVisible(messagesRef.current);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [markUnreadIfVisible]);

  // Kelola koneksi WebSocket realtime + reconnect backoff + close code 1008.
  useEffect(() => {
    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    function connect() {
      if (cancelled) return;
      setStatus("connecting");

      const ws = new WebSocket(buildOrderChatWsUrl(orderId));
      wsRef.current = ws;

      ws.onmessage = (evt) => {
        if (cancelled) return;
        const frame = parseWsServerFrame(evt.data);
        if (!frame) return;

        switch (frame.type) {
          case "connected":
            setStatus("connected");
            if (reconnectAttemptRef.current > 0) {
              // Sinkronkan pesan yang mungkin terlewat selama terputus.
              void loadLatestMessages();
            }
            reconnectAttemptRef.current = 0;
            break;
          case "message":
            shouldScrollToBottomRef.current = true;
            setMessages((prev) => mergeChatMessages(prev, [frame.data]));
            if (frame.data.senderId !== currentUserId) {
              void markUnreadIfVisible([frame.data]);
            }
            break;
          case "read":
            setMessages((prev) =>
              applyReadReceipt(prev, frame.data.messageIds),
            );
            break;
          case "error":
            toast.error(frame.message, { title: "Pesan gagal dikirim" });
            break;
        }
      };

      ws.onerror = () => {
        if (cancelled) return;
        toast.warning("Gangguan koneksi chat realtime.");
      };

      ws.onclose = (evt) => {
        if (wsRef.current === ws) {
          wsRef.current = null;
        }
        if (cancelled) return;

        const action = classifyWsClose(evt.code, evt.reason ?? "");
        if (action === "auth_redirect") {
          setStatus("disconnected");
          redirectToLogin();
          return;
        }

        if (action === "terminal_error") {
          const msg = evt.reason || "Koneksi chat ditolak oleh server.";
          setStatus("disconnected");
          toast.error(msg, { title: "Koneksi chat ditolak" });
          return;
        }

        if (action === "normal") {
          setStatus("disconnected");
          return;
        }

        setStatus("disconnected");
        if (reconnectAttemptRef.current < MAX_WS_RECONNECT_ATTEMPTS) {
          const delay = getReconnectDelayMs(reconnectAttemptRef.current);
          reconnectAttemptRef.current += 1;
          reconnectTimer = setTimeout(connect, delay);
        } else {
          toast.warning(
            "Koneksi terputus berulang kali. Klik Sambungkan Ulang untuk mencoba lagi.",
          );
        }
      };
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close(1000, "Component unmounted");
        wsRef.current = null;
      }
    };
  }, [
    currentUserId,
    loadLatestMessages,
    markUnreadIfVisible,
    orderId,
    reconnectSignal,
  ]);

  // Auto-scroll ke pesan terbaru hanya saat initial load / pesan baru masuk.
  useEffect(() => {
    if (shouldScrollToBottomRef.current) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
      shouldScrollToBottomRef.current = false;
    }
  }, [messages.length]);

  async function handleLoadOlder() {
    if (!hasMore || nextCursor === null || loadingMore) return;
    setLoadingMore(true);
    setRestError(null);
    try {
      const res = await fetchOrderMessages(orderId, { beforeId: nextCursor });
      shouldScrollToBottomRef.current = false;
      setMessages((prev) => mergeChatMessages(prev, res.data));
      setHasMore(res.meta.hasMore);
      setNextCursor(res.meta.nextCursor);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return;
      setRestError(
        e instanceof ApiError
          ? e.message || `Gagal memuat pesan lama (${e.status}).`
          : "Gagal memuat pesan lebih lama.",
      );
    } finally {
      setLoadingMore(false);
    }
  }

  function handleManualReconnect() {
    reconnectAttemptRef.current = 0;
    toast.info("Menyambungkan ulang chat…");
    setReconnectSignal((n) => n + 1);
  }

  function sendDraft() {
    const validated = validateOutgoingMessage(draft);
    if (!validated.ok) {
      toast.error(validated.error);
      return;
    }
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || status !== "connected") {
      toast.warning(
        "Chat belum terhubung. Tunggu sebentar atau sambungkan ulang.",
      );
      return;
    }

    try {
      ws.send(JSON.stringify(validated.payload));
      setDraft("");
    } catch {
      toast.error("Gagal mengirim pesan. Coba lagi.");
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendDraft();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendDraft();
    }
  }

  const trimmedLength = draft.trim().length;
  const canSend =
    status === "connected" &&
    trimmedLength > 0 &&
    trimmedLength <= MAX_CHAT_CONTENT_LENGTH;
  const connBadge = CONNECTION_META[status];

  return (
    <section
      aria-label="Live Chat Pesanan"
      className="flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white"
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-yellow-border bg-brand-yellow-soft px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">
            Chat Pesanan
          </h2>
          <p className="text-xs text-neutral-500">
            Komunikasi langsung terkait pesanan ini.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge label={connBadge.label} tone={connBadge.tone} />
          {status === "disconnected" ? (
            <button
              type="button"
              onClick={handleManualReconnect}
              className="rounded border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium hover:bg-neutral-100"
            >
              Sambungkan Ulang
            </button>
          ) : null}
        </div>
      </header>

      {restError ? (
        <div className="border-b border-neutral-200 p-3">
          <Alert variant="error" className="flex items-center justify-between gap-3">
            <span>{restError}</span>
            <button
              type="button"
              onClick={() => void loadLatestMessages()}
              className="shrink-0 rounded border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700"
            >
              Coba Lagi
            </button>
          </Alert>
        </div>
      ) : null}

      <div className="flex max-h-96 min-h-64 flex-col gap-3 overflow-y-auto p-4">
        {hasMore ? (
          <div className="text-center">
            <button
              type="button"
              disabled={loadingMore}
              onClick={() => void handleLoadOlder()}
              className="rounded border border-neutral-300 px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
            >
              {loadingMore ? "Memuat pesan lama…" : "Muat pesan lebih lama"}
            </button>
          </div>
        ) : null}

        {loadingInitial ? (
          <div aria-busy="true" className="space-y-2 py-4">
            <div className="h-10 w-2/3 animate-pulse rounded bg-neutral-100" />
            <div className="ml-auto h-10 w-1/2 animate-pulse rounded bg-neutral-100" />
          </div>
        ) : messages.length === 0 ? (
          <p className="my-auto text-center text-sm text-neutral-500">
            Belum ada pesan. Kirim pesan pertama untuk memulai percakapan.
          </p>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.senderId === currentUserId;
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-xl px-3.5 py-2 text-sm whitespace-pre-wrap break-words ${
                    isOwn
                      ? "bg-brand-green text-white"
                      : "border border-neutral-200 bg-surface text-ink"
                  }`}
                >
                  {msg.content}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-500">
                  <span>{formatDateTime(msg.createdAt)}</span>
                  {isOwn ? (
                    <>
                      <span>·</span>
                      <span>{msg.readAt ? "Dibaca" : "Terkirim"}</span>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
        <div ref={listEndRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-2 border-t border-neutral-200 bg-neutral-50 p-3"
      >
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label htmlFor="order-chat-input" className="sr-only">
              Tulis pesan chat
            </label>
            <textarea
              id="order-chat-input"
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                status === "connected"
                  ? "Tulis pesan… (Enter untuk kirim, Shift+Enter baris baru)"
                  : "Menunggu koneksi chat…"
              }
              className="w-full resize-none rounded border border-neutral-300 bg-white px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={!canSend}
            className="rounded-lg bg-brand-green px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-green-dark disabled:cursor-not-allowed disabled:opacity-50"
          >
            Kirim
          </button>
        </div>
        <div className="flex justify-between text-[11px] text-neutral-500 tabular-nums">
          <span>Tekan Enter untuk mengirim.</span>
          <span
            className={
              trimmedLength > MAX_CHAT_CONTENT_LENGTH ? "text-red-600" : ""
            }
          >
            {trimmedLength} / {MAX_CHAT_CONTENT_LENGTH}
          </span>
        </div>
      </form>
    </section>
  );
}
