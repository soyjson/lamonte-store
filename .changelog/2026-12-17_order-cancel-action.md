---
date: 2026-12-17
time: "15:41 WIB"
timezone: Asia/Jakarta
task: "Tombol Batalkan Pesanan di /orders/[id] + Endpoint Cancel Order Atomic"
prompt: "Pada http://localhost:4321/orders/{id}, tambahkan tombol 'batalkan pesanan'"
author: Antigravity
---

## Ringkasan Perubahan
Menambahkan kemampuan membatalkan pesanan berstatus `pending_payment` dari halaman detail pesanan (`/orders/[id]`) lengkap dengan pengembalian stok & kuota voucher secara atomic:
- Backend (`lamonte-backend-pretest/src/routes/orders.ts`): menambahkan `POST /api/orders/:id/cancel` dengan pemeriksaan ownership (pemilik order atau `admin`), atomic status guard (`WHERE id = $1 AND status = 'pending_payment'`), dan pemanggilan `restoreOrderResources(tx, ...)` dalam transaksi yang sama. Mengembalikan `403` untuk non-pemilik, `404` bila tidak ditemukan, dan `409` bila status bukan `pending_payment`.
- Frontend (`src/lib/endpoints.ts`, `src/lib/orders-query.ts`, `src/components/ui/ConfirmDialog.tsx`, `src/components/orders/OrderDetailView.tsx`): menambahkan `endpoints.orders.cancel`, mutasi `cancelOrder`, komponen modal `ConfirmDialog` aksesibel (`role="dialog"`, `aria-modal`, Escape/backdrop close, scroll lock, loading state), serta tombol **Batalkan Pesanan** (hanya tampil saat `status === "pending_payment"`), update cache order + invalidasi stok produk, dan umpan balik melalui toast global.

## File yang Berubah
- `[MODIFIED]` `../lamonte-backend-pretest/src/routes/orders.ts` — Menambahkan endpoint `POST /api/orders/:id/cancel` dengan atomic guard & `restoreOrderResources`.
- `[MODIFIED]` `src/lib/endpoints.ts` — Menambahkan `endpoints.orders.cancel(orderId)`.
- `[MODIFIED]` `src/lib/orders-query.ts` — Menambahkan `cancelOrder(orderId)` memakai `authApi`.
- `[CREATED]` `src/components/ui/ConfirmDialog.tsx` & `src/components/ui/ConfirmDialog.test.tsx` — Komponen dialog konfirmasi aksesibel + 3 unit test komponen (`15:45 WIB`).
- `[MODIFIED]` `src/components/orders/OrderDetailView.tsx` — Menambahkan tombol **Batalkan Pesanan** dengan modal `ConfirmDialog`, mutasi TanStack Query + invalidasi cache, dan notifikasi toast.

## Hasil Verifikasi
- Backend `bun run typecheck` (`lamonte-backend-pretest`): **PASS** (0 error)
- Frontend `bun run test -- --run` (Vitest): **PASS** (10 file test, 35/35 test lulus)
- Frontend `bunx tsc --noEmit`: **PASS** (0 error)
- Frontend `bun run build` (`astro build` SSR Node standalone): **PASS** (selesai 6.71s)

## Status
`COMPLETED ✅ (Approved by Kenzo — 2026-12-17 23:17 WIB)`
