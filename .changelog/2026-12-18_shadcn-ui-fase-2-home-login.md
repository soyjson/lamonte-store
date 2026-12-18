---
date: 2026-12-18
time: "16:00 WIB"
timezone: Asia/Jakarta
task: "Fase 2 PLANSHADCNUIUX — Redesign Beranda (Grid Vertikal Mobile) & Login dengan shadcn/ui"
prompt: "Eksekusi Fase 2 dari docs/plans/PLANSHADCNUIUX.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Memigrasikan halaman Beranda (`/`) dan Login (`/login`) ke komponen `shadcn/ui` bertema kuning-hijau Lamonte sekaligus mengembalikan tata letak produk terlaris di mobile menjadi susunan vertikal:
- **Beranda (`src/pages/index.astro`):**
  - Mengembalikan section **Rekomendasi Produk Terlaris** dari carousel horizontal menjadi **grid vertikal tersusun ke bawah pada layar mobile/sempit** (`grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5`), serta menghapus utility `@utility no-scrollbar` yang tidak lagi digunakan di `src/styles/global.css`.
  - Menyelaraskan tombol CTA, kartu produk, kartu hero highlight, 3 kartu promo, badge, dan banner error menggunakan `buttonVariants`, `badgeVariants`, `Alert`, dan struktur `data-slot="card"` `shadcn/ui`.
- **Tombol Salin Promo (`src/components/PromoCodeButton.tsx`):** dimigrasikan ke `shadcn/ui` `Button` (`variant="outline"`, `size="sm"`) dengan ikon fungsional `Copy`/`Check` (`aria-hidden="true"`) + feedback Sonner toast.
- **Revisi Mobile Header & Panel Menu Akun di Dock (`Layout.astro`, `MobileDockNav.tsx`, `MobileDockNav.test.tsx` — `16:36 WIB`):** menghapus `<AuthStatus />` dari header mobile, memindahkan akses akun ke item ke-4 dock (**Akun** dengan ikon `User`) yang membuka panel akun di antara header & dock (`z-[25]`, header & dock tetap tampil, tanpa logo/tombol close internal, tidak menutup saat **Akun** diklik ulang — menutup saat memilih menu dock lain atau `Escape`, event `lamonte:header-show`), serta mengubah **Keluar** menjadi baris menu teks merah seragam dengan **Pesanan** & **Admin** (3 unit test `MobileDockNav`).
- **Halaman Login (`src/pages/login.astro`, `src/components/LoginForm.tsx`, `LoginForm.test.tsx`, `src/test/setup.ts`):**
  - Dimigrasikan ke `shadcn/ui` `Input`, `Label`, `Checkbox` (Radix Checkbox di bawah input kata sandi untuk **Lihat kata sandi**), `Button` (submit & `asChild` **Lanjutkan dengan Google**), `Separator`, dan `data-slot="card"`.
  - Menambahkan polyfill `ResizeObserver` di `src/test/setup.ts` untuk pengujian Radix `Checkbox` di jsdom dan menyesuaikan `LoginForm.test.tsx`.

## File yang Berubah
- `[MODIFIED]` `.changelog/2026-12-18_shadcn-ui-fase-1-navbar-dock.md`, `docs/plans/PLANSHADCNUIUX.md`, `docs/PROJECT-STRUCTURE.md` — Menandai Fase 1 disetujui (`2026-12-18 15:56 WIB`) dan menyinkronkan peta struktur proyek.
- `[MODIFIED]` `src/pages/index.astro` — Mengembalikan Rekomendasi Terpilih menjadi grid vertikal di mobile (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`) dan menerapkan `shadcn/ui` `buttonVariants`, `badgeVariants`, `Alert`, dan kartu.
- `[MODIFIED]` `src/components/PromoCodeButton.tsx` — Migrasi ke `shadcn/ui` `Button` dengan ikon `Copy`/`Check`.
- `[MODIFIED]` `src/layouts/Layout.astro`, `src/components/MobileDockNav.tsx`, `src/components/MobileDockNav.test.tsx` — Menghapus `<AuthStatus />` di header mobile, menambahkan item **Akun** (`User` icon) di dock bawah dengan panel di antara header & dock (tanpa header/close internal, **Keluar** berupa item menu teks seperti **Pesanan**) + 3 unit test (`16:30 WIB`).
- `[MODIFIED]` `src/pages/login.astro`, `src/components/LoginForm.tsx`, `src/components/LoginForm.test.tsx` — Migrasi form login ke `shadcn/ui` (`Input`, `Label`, `Checkbox`, `Button`, `Separator`) + update unit test.
- `[MODIFIED]` `src/styles/global.css`, `src/components/ui/sonner.tsx`, & `src/test/setup.ts` — Menghapus utility `no-scrollbar`, menambahkan animasi Sonner khusus mobile (`< 768px`: muncul turun ke bawah, hilang naik ke atas + `swipeDirections: ["right", "top"]`, tetap slide kanan di `>= 768px`), serta menambahkan polyfill `ResizeObserver` untuk jsdom Vitest (`16:06 WIB`).

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (14 file test, 44/44 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` `@astrojs/vercel`): **PASS** (38.31s, `Complete!`)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅ (Approved by Kenzo — 2026-12-18 16:40 WIB)`
