---
date: 2026-12-17
time: "11:25 WIB"
timezone: Asia/Jakarta
task: "Fase 0 E-Commerce — Fondasi Shared, Pricing Tiers, Endpoints & Cart Store"
prompt: "Eksekusi Fase 0 dari docs/plans/PLANECOMMERCEFEATURES.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Membangun lapisan fondasi shared yang akan dipakai oleh fitur Products, Cart/Checkout, Orders, Live Chat, dan Admin:
- Menambahkan konfigurasi Vitest (`vitest.config.ts`) & setup `@testing-library/jest-dom/vitest`.
- Menambahkan SSOT endpoint backend di `src/lib/endpoints.ts`.
- Menambahkan utilitas formatting IDR/tanggal/status order (`src/lib/format.ts`) dan kalkulasi tier harga grosir (`src/lib/pricing.ts`).
- Membangun store keranjang berbasis `nanostores` (`src/stores/cart.ts`) dengan persistensi `localStorage` berversi (`lamonte_cart_v1`, SSR-safe) dan guard `minOrderQty` / `stock`.
- Menambahkan komponen UI primitif (`Alert`, `StatusBadge`/`OrderStatusBadge`, `Pagination`) dan island `CartBadge` yang terpasang di navbar `src/layouts/Layout.astro`.
- Menambahkan 11 unit test baru di `src/lib/format.test.ts`, `src/lib/pricing.test.ts`, dan `src/stores/cart.test.ts`.

## File yang Berubah
- `[MODIFIED]` `docs/plans/PLANECOMMERCEFEATURES.md` — Memperbarui mode ke `BERTAHAP` dan status ke `IN PROGRESS`.
- `[CREATED]` `vitest.config.ts` & `src/test/setup.ts` — Konfigurasi Vitest 5 (`dir: ./src`, `restoreMocks`, `jest-dom`).
- `[CREATED]` `src/lib/endpoints.ts` — Registry path REST & WebSocket backend Hono Lamonte.
- `[CREATED]` `src/lib/format.ts` & `src/lib/format.test.ts` — Formatter IDR, tanggal lokal, metadata status order + 3 unit test.
- `[CREATED]` `src/lib/pricing.ts` & `src/lib/pricing.test.ts` — Kalkulasi tier harga grosir, kelayakan beli, clamp kuantitas + 4 unit test.
- `[CREATED]` `src/stores/cart.ts` & `src/stores/cart.test.ts` — Nanostores cart state + persistensi `localStorage` SSR-safe + 4 unit test `jsdom`.
- `[CREATED]` `src/components/ui/Alert.tsx`, `src/components/ui/StatusBadge.tsx`, `src/components/ui/Pagination.tsx` — Komponen UI primitif selaras `docs/DESIGN-SYSTEM.md`.
- `[CREATED]` `src/components/CartBadge.tsx` — Badge jumlah keranjang hydration-safe di navbar.
- `[MODIFIED]` `src/layouts/Layout.astro` — Menambahkan link `/cart` dan island `<CartBadge client:load />` pada header.

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (4 file test, 14/14 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` SSR Node standalone): **PASS**
- `bun run check` (`astro check`): **FAIL** *(kendala bawaan repo: `@astrojs/check` belum mendukung `typescript@^7.0.2` yang terpasang di `package.json`)*

## Kendala & Risiko
- `astro check` tidak kompatibel dengan TypeScript 7.0 di `package.json`; validasi tipe `.ts`/`.tsx` menggunakan `bunx tsc --noEmit` dan validasi template `.astro` diverifikasi melalui `bun run build`.
- Link `/cart` di navbar belum memiliki halaman tujuan sampai Fase 2 selesai (sesuai urutan plan bertahap).

## Status
`COMPLETED ✅` (Approved by Kenzo — `2026-12-17 12:54 WIB`)
