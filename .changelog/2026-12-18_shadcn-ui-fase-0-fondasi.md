---
date: 2026-12-18
time: "14:57 WIB"
timezone: Asia/Jakarta
task: "Fase 0 PLANSHADCNUIUX — Fondasi shadcn/ui, Token Lamonte, Sonner Toast, Dialog, & Astro Dev Toolbar Off"
prompt: "Eksekusi Fase 0 dari docs/plans/PLANSHADCNUIUX.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Menyiapkan fondasi komponen library **shadcn/ui** untuk Astro 7 SSR + React 19 + Tailwind CSS v4 dengan tema warna kuning-hijau Lamonte serta menonaktifkan Astro Dev Toolbar bawaan:
- Menonaktifkan menu navigasi bawaan Astro (`devToolbar: { enabled: false }` di `astro.config.mjs`).
- Menambahkan path alias `"@/*": ["./src/*"]` di `tsconfig.json` (kompatibel TypeScript 7 tanpa `baseUrl`), `components.json` (`new-york`, Tailwind v4 CSS variables), dan `src/lib/utils.ts` (`cn`).
- Menginstal dependensi inti `shadcn/ui` via Bun (`clsx`, `tailwind-merge`, `class-variance-authority`, `tw-animate-css`, `lucide-react`, `sonner`, dan 7 primitif `@radix-ui/react-*`).
- Memetakan CSS variables `shadcn/ui` (`--primary` = `#15803d`, `--secondary` = `#fefce8`, `--accent` = `#ecfdf5`, `--background` = `#fafbf9`, dll.) di `src/styles/global.css` sambil menjaga seluruh token `--color-brand-*` dan base CSS aksesibilitas `antislop` (`cursor: pointer`/`not-allowed`, `:focus-visible`, `prefers-reduced-motion`).
- Menambahkan primitif `shadcn/ui` di `src/components/ui/`: `button.tsx`, `card.tsx`, `badge.tsx`, `input.tsx`, `label.tsx`, `textarea.tsx`, `checkbox.tsx`, `tabs.tsx`, `dialog.tsx`, `popover.tsx`, `separator.tsx`, `table.tsx`, `sonner.tsx`, serta menaikkan `Alert.tsx` dengan `cva` (`AlertTitle`, `AlertDescription`).
- Memigrasikan notifikasi global (`src/stores/toast.ts` + `src/components/ui/Toaster.tsx`) ke **shadcn/ui Sonner** pada posisi kanan atas (`top-right`), animasi slide masuk dari kanan & keluar ke kanan, tombol tutup di dalam kartu toast, serta `src/components/ui/ConfirmDialog.tsx` ke **shadcn/ui `Dialog` + `Button`** (`15:13 WIB`).
- Mengubah feedback sukses **Tambah ke Keranjang** di `src/components/products/ProductDetailPanel.tsx` agar menampilkan tombol **Lihat Keranjang** (`/cart`) di bawah tombol **Tambah ke Keranjang** (tanpa memunculkan toast sukses) (`15:13 WIB`).
- Menyesuaikan unit test terkait (`toast.test.ts`, `LoginForm.test.tsx`, `ProductDetailPanel.test.tsx`) dan memverifikasi seluruh 43 test lulus.

## File yang Berubah
- `[MODIFIED]` `docs/plans/PLANSHADCNUIUX.md` — Menandai status plan `IN PROGRESS` dan seluruh keputusan kunci disetujui Kenzo.
- `[MODIFIED]` `astro.config.mjs`, `tsconfig.json`, `package.json`, `bun.lock` — Nonaktifkan `devToolbar`, tambah alias `@/*`, dan instal dependensi `shadcn/ui`.
- `[CREATED]` `components.json`, `src/lib/utils.ts` — Konfigurasi `shadcn/ui` & helper `cn()`.
- `[MODIFIED]` `src/styles/global.css` — Menambahkan `@import "tw-animate-css"`, pemetaan semantic CSS variables `shadcn/ui` ke palet Lamonte, override animasi slide kanan, posisi tombol close di dalam toast, serta `align-items: flex-start` agar ikon sejajar di sisi atas title Sonner (`15:19 WIB`).
- `[CREATED]` `src/components/ui/{button,card,badge,input,label,textarea,checkbox,tabs,dialog,popover,separator,table,sonner}.tsx` — Komponen dasar `shadcn/ui` (Sonner `top-right`, `swipeDirections: ["right"]`).
- `[MODIFIED]` `src/components/ui/{Alert,Toaster,ConfirmDialog}.tsx`, `src/stores/toast.ts`, `src/components/products/ProductDetailPanel.tsx` — Migrasi `Alert`, `Toaster` (Sonner), `ConfirmDialog` (Radix `Dialog` + `Button`), dan tombol **Lihat Keranjang** setelah klik **Tambah ke Keranjang** (`15:13 WIB`).
- `[MODIFIED]` `src/stores/toast.test.ts`, `src/components/LoginForm.test.tsx`, `src/components/products/ProductDetailPanel.test.tsx` — Penyesuaian test untuk Sonner toast.

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (14 file test, 43/43 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` `@astrojs/vercel`): **PASS** (selesai 1m 56s, `Complete!`)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅ (Approved by Kenzo — 2026-12-18 15:21 WIB)`
