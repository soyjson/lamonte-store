---
date: 2026-12-19
time: "14:07 WIB"
timezone: Asia/Jakarta
task: "Fase 1 PLANLAMONAORDERS — Perbaikan Tab /orders, Route /orders/[order_number] & Hak Akses Pembayaran"
prompt: "Eksekusi Fase 1 dari docs/plans/PLANLAMONAORDERS.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Menyelesaikan perbaikan UX tab `/orders`, migrasi rute detail pesanan ke `/orders/[order_number]`, pengetatan hak akses pembayaran di backend & frontend, serta penghapusan chat per-pesanan dari halaman detail pesanan:
- **Backend (`lamonte-backend-pretest`):**
  - Menambahkan `parseOrderIdentifier` di `src/routes/orders.ts` agar `GET /api/orders/:id`, `POST /api/orders/:id/pay`, dan `POST /api/orders/:id/cancel` mendukung `orderNumber` (`LMT-...`) sekaligus tetap kompatibel dengan numeric `id`.
  - Menambahkan endpoint `POST /api/orders/:id/pay` khusus **pemilik pesanan** (`existing.userId === user.userId`, admin non-pemilik ditolak `403`): transisi atomic `pending_payment` → `paid` + `paidAt`, validasi belum kedaluwarsa, pencatatan komisi afiliasi, dan outbox event `ORDER_PAID`.
  - Memperketat `POST /api/orders/:id/cancel` agar hanya dapat dipanggil oleh pemilik pesanan (`existing.userId === user.userId`; admin non-pemilik ditolak `403`).
  - Menambahkan unit test `tests/order-identifier.test.ts`.
- **Frontend (`lamonte-frontend-pretest`):**
  - Menghilangkan ring/outline fokus saat item tab filter status diklik di `src/components/orders/OrderList.tsx` dan mengubah semua tautan detail pesanan menjadi `/orders/[order_number]`.
  - Memperbarui redirect pasca-checkout di `src/components/cart/CartCheckoutView.tsx` ke `/orders/${encodeURIComponent(res.data.orderNumber)}`.
  - Mengganti `src/pages/orders/[id].astro` dengan `src/pages/orders/[order_number].astro`, menghapus `<OrderChatPanel />` dari halaman detail pesanan, serta mengalihkan (`Astro.redirect("/orders")` / client `window.location.replace("/orders")`) otomatis bila pengguna non-pemilik menerima `403 Forbidden` (`14:22 WIB`).
  - Memperbarui `src/lib/endpoints.ts`, `src/lib/orders-query.ts`, dan `src/components/orders/OrderDetailView.tsx`: tombol **Bayar Sekarang** (+ `ConfirmDialog`), **Batalkan Pesanan** (+ `ConfirmDialog`), dan **OrderCountdown** hanya tampil untuk pemilik pesanan (`order.userId === currentUserId`) berstatus `pending_payment`; Admin non-pemilik hanya melihat detail pesanan (read-only).
  - Menambahkan 2 unit test komponen di `src/components/orders/OrderDetailView.test.tsx`.

## File yang Berubah
- `[MODIFIED]` `../lamonte-backend-pretest/src/routes/orders.ts` & `[CREATED]` `../lamonte-backend-pretest/tests/order-identifier.test.ts` — Lookup `:orderNumber` / `:id`, endpoint `POST /api/orders/:id/pay`, dan kunci ownership `pay` + `cancel` khusus pemilik pesanan.
- `[MODIFIED]` `src/lib/endpoints.ts` & `src/lib/orders-query.ts` — Mendukung `orderNumber` pada `detail`/`pay`/`cancel` serta helper `payOrder`.
- `[MODIFIED]` `src/components/orders/OrderList.tsx` — Menghapus ring/outline tab saat diklik dan mengarahkan tautan ke `/orders/[order_number]`.
- `[MODIFIED]` `src/components/cart/CartCheckoutView.tsx` — Mengalihkan checkout sukses ke `/orders/[order_number]`.
- `[CREATED]` `src/pages/orders/[order_number].astro` & `[DELETED]` `src/pages/orders/[id].astro` — Rute SSR berbasis `order_number` tanpa `<OrderChatPanel />`, dengan redirect otomatis ke `/orders` saat status `403 Forbidden` (`14:22 WIB`).
- `[MODIFIED]` `src/components/orders/OrderDetailView.tsx` & `[CREATED]` `src/components/orders/OrderDetailView.test.tsx` — Fitur pembayaran + countdown khusus pemilik pesanan (admin read-only), fallback redirect client-side ke `/orders` pada `403`, + 2 unit test (`14:22 WIB`).

## Hasil Verifikasi
- Backend `bun test`: **PASS** (25 pass, 0 fail, 48 integration skipped)
- Backend `bun run typecheck`: **PASS** (0 error)
- Frontend `bun run test -- --run`: **PASS** (17 file test, 52/52 test lulus)
- Frontend `bunx tsc --noEmit`: **PASS** (0 error)
- Frontend `bun run build`: **PASS** (22.44s, `Complete!`)
- Frontend `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅` *(Approved 2026-12-19 14:27 WIB)*
