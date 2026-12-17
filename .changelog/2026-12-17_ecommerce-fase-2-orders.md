---
date: 2026-12-17
time: "13:06 WIB"
timezone: Asia/Jakarta
task: "Fase 2 E-Commerce — Fitur Cart, Checkout & Orders (/cart, /orders, /orders/[id])"
prompt: "Eksekusi Fase 2 dari docs/plans/PLANECOMMERCEFEATURES.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Mengimplementasikan alur lengkap keranjang belanja, checkout tervalidasi, serta halaman daftar dan detail pesanan:
- Menambahkan `src/lib/checkout-schema.ts` menggunakan Zod v4 (validasi `shippingAddress` 5–500 karakter, `voucherCode` regex `^[A-Za-z0-9_-]{3,32}$` dinormalisasi ke UPPERCASE, `affiliateCode` opsional, dan `buildCheckoutPayload` yang menjamin tidak pernah mengirim `unitPrice`).
- Menambahkan `src/lib/orders-query.ts` menggunakan `authApi` (otomatis redirect ke login saat `401`) dengan `ordersListQueryOptions`, `orderDetailQueryOptions`, dan mutasi `submitCheckout`.
- Menambahkan `src/pages/cart.astro` & `src/components/cart/CartCheckoutView.tsx` (atur qty/hapus item keranjang, CTA login tanpa hapus keranjang bagi tamu, form checkout RHF + Zod v4, mapping error `400`/`409`/`422`/`429`, pembersihan keranjang + redirect ke `/orders/:id` saat sukses).
- Menambahkan halaman terproteksi SSR `src/pages/orders/index.astro` (`OrderList.tsx` dengan filter status klien) dan `src/pages/orders/[id].astro` (validasi integer positif + handling 403/404, `OrderDetailView.tsx`, dan `OrderCountdown.tsx` berbasis deadline).
- Menambahkan 3 unit test baru di `src/lib/checkout-schema.test.ts`.

## File yang Berubah
- `[MODIFIED]` `.changelog/2026-12-17_ecommerce-fase-1-products.md`, `docs/plans/PLANECOMMERCEFEATURES.md`, `docs/PROJECT-STRUCTURE.md` — Menandai Fase 1 disetujui (`2026-12-17 13:03 WIB`) dan menyinkronkan peta struktur proyek.
- `[MODIFIED]` `src/lib/endpoints.ts` — Menyesuaikan endpoint checkout menjadi `POST /api/orders/checkout` sesuai `lamonte-backend-pretest/src/routes/orders.ts` (`13:26 WIB`).
- `[CREATED]` `src/lib/checkout-schema.ts` & `src/lib/checkout-schema.test.ts` — Skema Zod v4 checkout (termasuk regex & normalisasi UPPERCASE `voucherCode` & `affiliateCode`), builder payload tanpa `unitPrice`, + 3 unit test.
- `[CREATED]` `src/lib/orders-query.ts` — TanStack Query options dan mutasi checkout memakai `authApi`.
- `[CREATED]` `src/components/cart/CartCheckoutView.tsx` — UI keranjang + form checkout RHF/Zod + handling error & rate-limit.
- `[CREATED]` `src/components/orders/OrderCountdown.tsx` — Countdown batas bayar berbasis `Date.now()` (hydration-safe).
- `[CREATED]` `src/components/orders/OrderList.tsx` — Daftar pesanan + filter status & tombol muat ulang.
- `[CREATED]` `src/components/orders/OrderDetailView.tsx` — Detail pesanan (status, countdown, alamat, tabel item snapshot harga, subtotal/diskon/total).
- `[CREATED]` `src/pages/cart.astro` — Halaman keranjang & checkout.
- `[CREATED]` `src/pages/orders/index.astro` — Halaman daftar pesanan SSR (`requireUser`).
- `[CREATED]` `src/pages/orders/[id].astro` — Halaman detail pesanan SSR (`requireUser`, validasi ID, handling 403/404).

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (6 file test, 20/20 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` SSR Node standalone): **PASS** (selesai 4.72s)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅` (Approved by Kenzo — `2026-12-17 13:30 WIB`)
