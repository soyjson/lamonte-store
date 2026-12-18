---
date: 2026-12-18
time: "15:24 WIB"
timezone: Asia/Jakarta
task: "Fase 1 PLANSHADCNUIUX — Mobile Bottom Dock, Desktop Auto-Hide Header, Icon Keranjang & UserMenuPopover shadcn/ui"
prompt: "Eksekusi Fase 1 dari docs/plans/PLANSHADCNUIUX.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Menerapkan ulang UX navigasi seluruh situs untuk mobile dan tablet/desktop dengan komponen `shadcn/ui`:
- **Mobile Bottom Dock (`src/components/MobileDockNav.tsx` + `MobileDockNav.test.tsx`):** menggantikan hamburger full-screen (`MobileNavMenu`) menjadi dock bawah tetap (`md:hidden`, `min-h-14` tap target ≥ 44px, `pb-[env(safe-area-inset-bottom)]`) berisi ikon fungsional + label ringkas (**Beranda**, **Produk**, **Keranjang** + badge angka real-time, **Pesanan** / **Masuk**, dan **Admin** khusus `role === "admin"`), disertai clearance bawah footer (`pb-20 md:pb-0`) agar konten tidak tertutup dock.
- **Scroll Header Lintas Breakpoint (Mobile, Tablet, Desktop — `src/layouts/Layout.astro`):** perilaku header disamakan untuk semua ukuran layar (promo bar hanya muncul saat scroll di puncak; `<header>` menghilang 1:1 mengikuti scroll ke bawah tanpa animasi keluar terpisah, dan beranimasi turun hanya saat muncul kembali ketika scroll ke atas); pada layar mobile (`< md`), logo Lamonte diposisikan tepat di tengah (`justify-center`) dengan tombol akun `UserMenuPopover` di sisi kanan secara absolut agar tidak menggeser posisi tengah logo (`15:50 WIB`).
- **Ikon Keranjang Dekat `<AuthStatus />` (`src/components/CartIconButton.tsx`):** menggantikan tautan teks "Keranjang" di sisi kiri menjadi tombol ikon keranjang berbasis `shadcn/ui` `Button` + badge angka kuning di sisi kanan berdekatan langsung dengan `<AuthStatus />`.
- **Migrasi `UserMenuPopover` & `AuthStatus` ke `shadcn/ui`:** memigrasikan `UserMenuPopover.tsx` ke `shadcn/ui` `Popover`, `Button`, `Badge`, dan `Separator` (tetap menampilkan nama user + ikon hamburger di sisi kanan, serta mengunci auto-hide header saat popover terbuka) dan memakai `buttonVariants` di `AuthStatus.astro`.

## File yang Berubah
- `[MODIFIED]` `.changelog/2026-12-18_shadcn-ui-fase-0-fondasi.md`, `docs/plans/PLANSHADCNUIUX.md`, `docs/PROJECT-STRUCTURE.md` — Menandai Fase 0 disetujui (`2026-12-18 15:21 WIB`) dan menyinkronkan peta struktur proyek.
- `[CREATED]` `src/components/MobileDockNav.tsx` & `src/components/MobileDockNav.test.tsx` — Mobile bottom dock berbasis ikon e-commerce + 2 unit test komponen.
- `[CREATED]` `src/components/CartIconButton.tsx` — Tombol ikon keranjang berbasis `shadcn/ui` `Button` + badge jumlah kuning untuk tablet/desktop.
- `[DELETED]` `src/components/MobileNavMenu.tsx`, `src/components/MobileNavMenu.test.tsx`, `src/components/CartBadge.tsx` — Digantikan oleh `MobileDockNav` dan `CartIconButton`.
- `[MODIFIED]` `src/components/UserMenuPopover.tsx`, `src/components/UserMenuPopover.test.tsx`, `src/components/AuthStatus.astro` — Migrasi ke `shadcn/ui` `Popover`/`Button`/`Badge`/`Separator` + kunci auto-hide header saat popover terbuka.
- `[MODIFIED]` `src/layouts/Layout.astro` & `src/components/UserMenuPopover.tsx` — Menyamakan scroll header (hilang 1:1 saat scroll turun, animasi hanya saat muncul naik, promo bar hanya di puncak) untuk mobile + tablet/desktop, memposisikan logo Lamonte di tengah pada mobile, serta merapikan lebar trigger `UserMenuPopover` di layar sempit (`15:50 WIB`).

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (14 file test, 43/43 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` `@astrojs/vercel`): **PASS** (39.70s, `Complete!`)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅ (Approved by Kenzo — 2026-12-18 15:56 WIB)`
