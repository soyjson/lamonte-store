import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ChevronLeft, MessageCircle, RotateCcw, Send, X } from "lucide-react";
import { ApiError } from "../lib/api";
import {
  MAX_LAMONA_HISTORY_TURNS,
  MAX_LAMONA_MESSAGE_LENGTH,
  sendLamonaMessage,
} from "../lib/lamona-query";
import type { LamonaHistoryTurn, LamonaSource } from "../types/api";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";

interface UiChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: LamonaSource[];
  isError?: boolean;
}

const SESSION_STORAGE_KEY = "lamonte_lamona_chat_v1";

const WELCOME_MESSAGE: UiChatMessage = {
  id: "lamona-welcome",
  role: "assistant",
  content:
    "Halo! Saya Lamona, asisten belanja Lamonte. Tanyakan apa saja seputar katalog pakaian anak, harga grosir bertingkat, Paket Usaha, atau promo voucher aktif.",
};

const QUICK_PROMPTS = [
  "Produk terlaris apa saja?",
  "Promo voucher aktif hari ini?",
  "Info Paket Usaha untuk reseller",
  "Bagaimana cara dapat harga grosir?",
] as const;

function loadStoredMessages(): UiChatMessage[] {
  if (typeof window === "undefined") return [WELCOME_MESSAGE];
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return [WELCOME_MESSAGE];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return [WELCOME_MESSAGE];
    const valid = parsed.filter(
      (item): item is UiChatMessage =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as UiChatMessage).id === "string" &&
        ((item as UiChatMessage).role === "user" ||
          (item as UiChatMessage).role === "assistant") &&
        typeof (item as UiChatMessage).content === "string",
    );
    return valid.length > 0 ? valid : [WELCOME_MESSAGE];
  } catch {
    return [WELCOME_MESSAGE];
  }
}

function saveStoredMessages(messages: readonly UiChatMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(messages.slice(-24)),
    );
  } catch {
    /* Abaikan jika sessionStorage tidak tersedia / penuh. */
  }
}

export default function LamonaChatWidget() {
  const [open, setOpen] = useState(false);
  const [showMobileLabel, setShowMobileLabel] = useState(true);
  const [messages, setMessages] = useState<UiChatMessage[]>([WELCOME_MESSAGE]);
  const [hydrated, setHydrated] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setMessages(loadStoredMessages());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveStoredMessages(messages);
    }
  }, [hydrated, messages]);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
      textareaRef.current?.focus();
    }
  }, [open, messages.length, sending]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Di mobile, tampilkan label "Tanya Lamona" saat halaman dimuat lalu sembunyikan setelah 5 detik atau saat halaman di-scroll
  useEffect(() => {
    if (!showMobileLabel || typeof window === "undefined") return;

    const hide = () => setShowMobileLabel(false);
    const timer = window.setTimeout(hide, 5_000);
    const onScroll = () => hide();

    window.addEventListener("scroll", onScroll, { passive: true, once: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [showMobileLabel]);

  // Kunci scroll halaman di belakang saat tampilan chat layar penuh aktif di mobile (< 768px)
  useEffect(() => {
    if (
      !open ||
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const mq = window.matchMedia("(max-width: 767px)");
    const syncBodyOverflow = () => {
      document.body.style.overflow = mq.matches ? "hidden" : "";
    };
    syncBodyOverflow();
    mq.addEventListener("change", syncBodyOverflow);
    return () => {
      mq.removeEventListener("change", syncBodyOverflow);
      document.body.style.overflow = "";
    };
  }, [open]);

  async function sendPrompt(rawText: string) {
    const text = rawText.trim();
    if (!text || text.length > MAX_LAMONA_MESSAGE_LENGTH || sending) return;

    const history: LamonaHistoryTurn[] = messages
      .filter((m) => m.id !== WELCOME_MESSAGE.id && !m.isError)
      .slice(-MAX_LAMONA_HISTORY_TURNS)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: UiChatMessage = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      role: "user",
      content: text,
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraft("");
    setSending(true);

    try {
      const res = await sendLamonaMessage({ message: text, history });
      const assistantMsg: UiChatMessage = {
        id: `lamona-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: "assistant",
        content: res.data.reply,
        sources: res.data.sources,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (e) {
      const errorText =
        e instanceof ApiError
          ? e.body.error ||
            `Maaf, Lamona sedang tidak dapat memproses pertanyaan (${e.status}).`
          : "Maaf, koneksi ke Lamona sedang terkendala. Silakan coba lagi sebentar.";
      setMessages((prev) => [
        ...prev,
        {
          id: `lamona-err-${Date.now()}`,
          role: "assistant",
          content: errorText,
          isError: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendPrompt(draft);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendPrompt(draft);
    }
  }

  function handleReset() {
    setMessages([WELCOME_MESSAGE]);
    setDraft("");
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        /* Abaikan. */
      }
    }
  }

  const trimmedLen = draft.trim().length;
  const canSend =
    !sending && trimmedLen > 0 && trimmedLen <= MAX_LAMONA_MESSAGE_LENGTH;
  const showQuickPrompts = messages.length === 1 && !sending;

  return (
    <>
      {open ? (
        <section
          aria-label="Live Chat Lamona"
          className="fixed inset-0 z-50 flex flex-col bg-white md:inset-auto md:right-6 md:bottom-22 md:h-[min(560px,calc(100dvh-7.5rem))] md:w-full md:max-w-sm md:overflow-hidden md:rounded-2xl md:border md:border-neutral-200 md:shadow-xl"
        >
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-brand-yellow-border bg-brand-yellow-soft px-3 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] md:px-4 md:pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Kembali dari chat Lamona"
                onClick={() => setOpen(false)}
                className="h-10 w-10 shrink-0 md:hidden"
              >
                <ChevronLeft className="size-5" aria-hidden="true" />
              </Button>
              <img
                src="/lamona.png"
                alt="Profil Lamona"
                width={36}
                height={36}
                draggable={false}
                className="h-9 w-9 shrink-0 rounded-full border border-brand-yellow-border bg-white object-contain p-0.5"
              />
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-ink">Lamona</h2>
                <p className="truncate text-[11px] text-ink-muted">
                  Asisten Produk &amp; Info Lamonte
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Mulai percakapan baru"
                title="Mulai percakapan baru"
                onClick={handleReset}
                className="h-10 w-10 md:h-8 md:w-8"
              >
                <RotateCcw className="size-4 md:size-3.5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Tutup chat Lamona"
                title="Tutup"
                onClick={() => setOpen(false)}
                className="hidden h-8 w-8 md:inline-flex"
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-surface/60 px-4 py-4">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const linkSources = (msg.sources ?? []).filter(
                (src) => Boolean(src.url) && src.kind === "product",
              );

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap wrap-break-word ${
                      isUser
                        ? "rounded-br-sm bg-brand-green text-white"
                        : msg.isError
                          ? "rounded-bl-sm border border-red-200 bg-red-50 text-red-700"
                          : "rounded-bl-sm border border-neutral-200 bg-white text-ink shadow-2xs"
                    }`}
                  >
                    {msg.content}
                  </div>

                  {!isUser && linkSources.length > 0 ? (
                    <div className="mt-1.5 flex max-w-[90%] flex-wrap gap-1.5">
                      {linkSources.slice(0, 3).map((src) => (
                        <a
                          key={`${msg.id}-${src.url}-${src.title}`}
                          href={src.url}
                          className="inline-flex min-h-9 items-center rounded-lg border border-brand-green-border bg-brand-green-soft px-3 py-1.5 text-xs font-semibold text-brand-green transition-colors hover:bg-brand-green hover:text-white md:min-h-0 md:px-2.5 md:py-1"
                        >
                          {src.title}
                        </a>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}

            {showQuickPrompts ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendPrompt(prompt)}
                    className="min-h-10 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-left text-xs font-medium text-ink shadow-2xs transition-colors hover:border-brand-green hover:bg-brand-green-soft hover:text-brand-green md:min-h-0 md:rounded-lg md:px-2.5 md:py-1.5"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}

            {sending ? (
              <div className="flex items-start">
                <div
                  role="status"
                  className="rounded-2xl rounded-bl-sm border border-neutral-200 bg-white px-3.5 py-2 text-xs text-ink-muted"
                >
                  Lamona sedang mencari info…
                </div>
              </div>
            ) : null}

            <div ref={listEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="shrink-0 space-y-1.5 border-t border-neutral-200 bg-white px-3 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:bg-neutral-50 md:p-3"
          >
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Label htmlFor="lamona-chat-input" className="sr-only">
                  Tulis pertanyaan untuk Lamona
                </Label>
                <Textarea
                  ref={textareaRef}
                  id="lamona-chat-input"
                  rows={1}
                  value={draft}
                  disabled={sending}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Tanya produk, harga grosir, atau promo…"
                  className={`max-h-28 min-h-11 resize-none py-2.5 text-sm placeholder:truncate md:max-h-24 md:min-h-10 md:py-2 ${
                    draft.length === 0
                      ? "h-11 overflow-hidden whitespace-nowrap md:h-10"
                      : ""
                  }`}
                />
              </div>
              <Button
                type="submit"
                size="icon-lg"
                disabled={!canSend}
                aria-label="Kirim pesan ke Lamona"
                className="h-11 w-11 shrink-0 rounded-full md:h-10 md:w-10 md:rounded-xl"
              >
                <Send className="size-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="flex justify-between px-1 text-[11px] text-ink-muted tabular-nums">
              <span>Enter untuk kirim</span>
              <span
                className={
                  trimmedLen > MAX_LAMONA_MESSAGE_LENGTH
                    ? "font-semibold text-red-600"
                    : ""
                }
              >
                {trimmedLen} / {MAX_LAMONA_MESSAGE_LENGTH}
              </span>
            </div>
          </form>
        </section>
      ) : null}

      <div
        className={`fixed right-4 bottom-20 z-40 md:right-6 md:bottom-6 ${
          open ? "hidden md:block" : "block"
        }`}
      >
        <Button
          type="button"
          size="lg"
          aria-label={open ? "Tutup chat Lamona" : "Buka chat Lamona"}
          aria-expanded={open}
          data-mobile-label={showMobileLabel ? "visible" : "hidden"}
          onClick={() => {
            setShowMobileLabel(false);
            setOpen((prev) => !prev);
          }}
          className="h-12 gap-0 rounded-full px-3.5 py-0 shadow-lg md:px-4"
        >
          {open ? (
            <X className="size-5 shrink-0" aria-hidden="true" />
          ) : (
            <MessageCircle className="size-5 shrink-0" aria-hidden="true" />
          )}
          <span
            className={`inline-grid transition-[grid-template-columns,margin,opacity] duration-300 ease-out md:ml-2 md:grid-cols-[1fr] md:opacity-100 ${
              showMobileLabel
                ? "ml-2 grid-cols-[1fr] opacity-100"
                : "ml-0 grid-cols-[0fr] opacity-0"
            }`}
          >
            <span className="overflow-hidden text-sm font-semibold whitespace-nowrap">
              {open ? "Tutup" : "Tanya Lamona"}
            </span>
          </span>
        </Button>
      </div>
    </>
  );
}
