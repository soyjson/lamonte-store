---
date: 2026-12-19
time: "14:36 WIB"
timezone: Asia/Jakarta
task: "Fase 3 PLANLAMONAORDERS — Widget Live Chat Global Lamona (Kanan Bawah Semua Halaman) & Pembersihan Chat Pesanan Lama"
prompt: "Eksekusi Fase 3 dari docs/plans/PLANLAMONAORDERS.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Menghadirkan widget **Live Chat Global Lamona (RAG)** di kanan bawah seluruh halaman dan membersihkan seluruh modul chat per-pesanan lama di frontend:
- **Kontrak & Helper API (`src/types/api.ts`, `src/lib/endpoints.ts`, `src/lib/lamona-query.ts`):**
  - Menambahkan tipe `LamonaDocKind`, `LamonaSource`, `LamonaHistoryTurn`, `LamonaChatRequest`, dan `LamonaChatResponse`.
  - Menambahkan `endpoints.assistant.chat` (`/api/assistant/chat`) serta helper publik `sendLamonaMessage()` (dapat diakses tamu maupun pengguna login).
- **Widget Floating Global (`src/components/LamonaChatWidget.tsx`, `src/components/LamonaChatWidget.test.tsx`, `src/layouts/Layout.astro`, `src/pages/index.astro`):**
  - Membuat tombol melayang kanan bawah (`fixed right-4 bottom-20 z-40 md:right-6 md:bottom-6`, aman di atas `MobileDockNav` pada layar mobile) dengan ikon fungsional `MessageCircle` / `X`; saat dibuka pada mobile (`< md`) tampil **layar penuh bergaya aplikasi chat** (`fixed inset-0 z-50 flex flex-col bg-white`, tombol kembali `ChevronLeft`, area pesan `flex-1`, input menempel bawah dengan safe-area inset + placeholder single-line `truncate` saat kosong, kunci scroll body, tanpa `role="dialog"`), sedangkan pada `md+` tampil sebagai panel chat di kanan bawah (`15:00 WIB`).
  - Menyertakan sapaan awal **Lamona**, 4 chip pertanyaan cepat, bubble percakapan user/Lamona, link rujukan produk langsung ke `/products/[slug]`, indikator loading, tombol reset percakapan (`RotateCcw`), tutup via `Escape`, dan persistensi ringan `sessionStorage`.
  - Memasang `<LamonaChatWidget client:load />` di `Layout.astro` serta menyelaraskan copy Beranda & Footer dari chat pesanan menjadi **Asisten Lamona**.
  - Menambahkan 2 unit test komponen di `src/components/LamonaChatWidget.test.tsx`.
- **Pembersihan Chat Pesanan Lama & Sinkronisasi Dokumentasi:**
  - Menghapus `OrderChatPanel.tsx`, `chat-query.ts`, `chat-ws.ts`, `chat-ws.test.ts`, serta endpoint chat pesanan yang tidak lagi digunakan di `endpoints.ts`.
  - Memperbarui `docs/PROJECT-STRUCTURE.md` dan `docs/DESIGN-SYSTEM.md`.

## File yang Berubah
- `[CREATED]` `src/components/LamonaChatWidget.tsx` & `src/components/LamonaChatWidget.test.tsx` — Live chat global chatbot RAG **Lamona** kanan bawah semua halaman (layar penuh bergaya chat di mobile `< md`, panel kanan bawah di `md+`) + 2 unit test komponen (`14:53 WIB`).
- `[CREATED]` `src/lib/lamona-query.ts` — Helper POST `/api/assistant/chat` publik.
- `[MODIFIED]` `src/types/api.ts`, `src/lib/endpoints.ts`, `src/layouts/Layout.astro`, `src/pages/index.astro` — Kontrak tipe Lamona, registrasi endpoint, pemasangan widget di seluruh halaman, & penyesuaian copy Beranda/Footer.
- `[DELETED]` `src/components/orders/OrderChatPanel.tsx`, `src/lib/chat-query.ts`, `src/lib/chat-ws.ts`, `src/lib/chat-ws.test.ts` — Penghapusan modul chat per-pesanan lama yang digantikan oleh Lamona.
- `[MODIFIED]` `docs/PROJECT-STRUCTURE.md` & `docs/DESIGN-SYSTEM.md` — Sinkronisasi struktur direktori & dokumentasi pola interaksi Lamona.

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (17 file test, 49/49 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` `@astrojs/vercel`): **PASS** (22.57s, `Complete!`)
- Audit `antislop` (`—`, `←`, `→` di `src/pages`, `src/components`, `src/layouts`): **PASS** (`SLOP_COUNT=0`)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅` *(Approved 2026-12-19 15:08 WIB)*
