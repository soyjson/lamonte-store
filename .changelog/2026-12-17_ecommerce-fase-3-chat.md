---
date: 2026-12-17
time: "13:33 WIB"
timezone: Asia/Jakarta
task: "Fase 3 E-Commerce — Live Chat per Order (REST Cursor Pagination + WebSocket)"
prompt: "Eksekusi Fase 3 dari docs/plans/PLANECOMMERCEFEATURES.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Mengimplementasikan fitur live chat per pesanan yang terhubung ke REST cursor pagination dan WebSocket backend Hono (`/ws/orders/:id`):
- Menambahkan `src/lib/chat-query.ts` menggunakan `authApi` (`fetchOrderMessages` dengan `beforeId`/`limit` dan `markOrderMessagesRead`).
- Menambahkan `src/lib/chat-ws.ts` berisi builder URL `ws:`/`wss:` same-origin, validasi pesan keluar (1–1000 karakter), parser/type-guard `WsServerFrame` (`connected | message | read | error`), helper merge & deduplikasi kronologis (`mergeChatMessages`), penerapan status baca (`applyReadReceipt`), klasifikasi close code `1008` (redirect login untuk `Unauthorized`/`Token expired` vs terminal error tanpa redirect loop untuk `Forbidden`/`Forbidden origin`), serta exponential backoff reconnect.
- Menambahkan `src/components/orders/OrderChatPanel.tsx` (status koneksi realtime, tombol "Muat pesan lebih lama", pembedaan bubble sendiri vs lawan bicara + indikator `Terkirim`/`Dibaca`, auto mark-read saat tab aktif, reconnect manual, dan form kirim pesan dengan batas 1000 karakter).
- Memasang `<OrderChatPanel client:load />` di `src/pages/orders/[id].astro`.
- Menambahkan 5 unit test di `src/lib/chat-ws.test.ts`.

## File yang Berubah
- `[MODIFIED]` `.changelog/2026-12-17_ecommerce-fase-2-orders.md`, `docs/plans/PLANECOMMERCEFEATURES.md`, `docs/PROJECT-STRUCTURE.md` — Menandai Fase 2 disetujui (`2026-12-17 13:30 WIB`) dan menyinkronkan peta struktur proyek.
- `[CREATED]` `src/lib/chat-query.ts` — Helper REST `GET /api/orders/:id/messages` (cursor `beforeId`) & `POST /api/orders/:id/messages/read`.
- `[CREATED]` `src/lib/chat-ws.ts` & `src/lib/chat-ws.test.ts` — Utilitas WebSocket chat (URL builder, frame parser, dedupe/sort, read receipt, close 1008 classifier, backoff) + 5 unit test.
- `[CREATED]` `src/components/orders/OrderChatPanel.tsx` — Panel live chat interaktif per pesanan.
- `[MODIFIED]` `src/pages/orders/[id].astro` — Memasang `OrderChatPanel` di halaman detail pesanan & prefetch `fetchProductLookupMap()` secara paralel di SSR (`13:54 WIB`).
- `[MODIFIED]` `src/lib/products-query.ts` & `src/components/orders/OrderDetailView.tsx` — Menampilkan nama produk + SKU + link detail pada tabel Rincian Item `/orders/[id]` menggunakan lookup produk dari `GET /api/products` (fallback `Product #{id}` hanya bila produk nonaktif/tidak ditemukan).

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (7 file test, 25/25 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` SSR Node standalone): **PASS** (selesai 7.42s)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅` (Approved by Kenzo — `2026-12-17 13:56 WIB`)
