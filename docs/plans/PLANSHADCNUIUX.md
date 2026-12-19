# PLANSHADCNUIUX — Redesign UI/UX Menyeluruh dengan shadcn/ui, antislop, Mobile Dock & Auto-Hide Navbar

> **Status:** COMPLETED
> **Goal:** Memigrasikan seluruh komponen UI aplikasi Lamonte ke **shadcn/ui** (Button, Card, Badge, Input, Label, Textarea, Checkbox, Tabs, Dialog, Popover, Sonner Toast, Alert, Separator, Table, Pagination), memperbarui UX navigasi (**Mobile Bottom Dock** berbasis ikon & **Desktop Auto-Hide Header** saat scroll, ikon keranjang di dekat `<AuthStatus />`, menonaktifkan Astro Dev Toolbar), mengembalikan section **Rekomendasi Terpilih** di Beranda menjadi susunan vertikal di mobile, serta memastikan seluruh halaman lulus filter **`antislop`** (R-01 s.d. R-40, C-1 s.d. C-5, dan Delivery Gate).
> **Mode:** BERTAHAP (dipilih Kenzo, 2026-12-18)
> **Aturan eksekusi (BERTAHAP):** 1 fase per iterasi → `IMPLEMENTED — AWAITING APPROVAL` → approve Kenzo (ceklis kotak) → tanya Kenzo apakah lanjut → lanjut ke fase berikutnya hanya bila diinstruksikan. Tanpa auto-commit.

---

## 0. Ringkasan Temuan, Design Read & Baseline

- **Design Read (`antislop` R-37):** Storefront dan web app e-commerce grosir pakaian anak (reseller B2B & pembeli retail) Lamonte, dengan bahasa visual retail hangat berbasis hijau daun (`#15803d`) dan kuning citrus (`#facc15`) di kanvas `#fafbf9`, dial **`ENERGY 2 / RHYTHM 2 / MOTION 1`**.
- **Kondisi Eksisting:**
  - Styling memakai Tailwind CSS v4 (`@tailwindcss/vite`) di `src/styles/global.css` tanpa `components.json` dan tanpa komponen `shadcn/ui`.
  - Navigasi mobile memakai `MobileNavMenu.tsx` (hamburger full-screen overlay) dan Astro Dev Toolbar masih aktif saat `bun run dev` (bertabrakan dengan dock bawah).
  - Navigasi desktop memakai sticky header statis dengan tautan teks "Keranjang" di sisi kiri, terpisah dari `<AuthStatus />`.
  - Section Rekomendasi Produk Terlaris di `src/pages/index.astro` memakai horizontal scroll-snap carousel pada `< lg`.
  - Toast memakai store Nanostores + `Toaster.tsx` kustom; dialog konfirmasi memakai `ConfirmDialog.tsx` kustom; popover akun memakai `UserMenuPopover.tsx` kustom.
- **Skills yang Diterapkan:** `antislop` (Mode 1: DURING), `astro`, `vercel-react-best-practices`, `dependency-research`, `vitest`, `react-hook-form`, `zod-4`.

---

## 1. Keputusan Kunci yang Memerlukan Persetujuan

| # | Topik | Rekomendasi | Status |
|---|---|---|---|
| 1 | **Menu Navigasi Bawaan Astro** | Menonaktifkan Astro Dev Toolbar lewat `devToolbar: { enabled: false }` di `astro.config.mjs` agar tidak menumpuk di atas Mobile Bottom Dock saat dev. | Disetujui Kenzo |
| 2 | **Library Komponen & Toast** | Memasang `shadcn/ui` (style `new-york`, Tailwind v4 CSS variables yang dipetakan ke palet Lamonte: `--primary` = `#15803d`, `--secondary`/`--accent` = kuning lembut Lamonte) + `sonner` sebagai Toast resmi `shadcn/ui`. Kontrak `toast.success/error/warning/info` di `src/stores/toast.ts` dibungkus/diselaraskan ke `sonner` agar seluruh caller tetap ringkas. | Disetujui Kenzo |
| 3 | **Ikon Navigasi & Aturan `antislop` R-04** | Menggunakan ikon fungsional yang relevan langsung dengan aksi e-commerce (Beranda, Katalog/Produk, Keranjang Belanja, Pesanan/Akun, Panel Admin, Chevron/Close) dengan alasan fungsional tertulis di `docs/DESIGN-SYSTEM.md` (tidak memakai ikon dekoratif generik seperti sparkle/magic/lightning). | Disetujui Kenzo |
| 4 | **Struktur Mobile Bottom Dock (`< md`)** | Fixed bottom dock (`z-40`, `min-h-16`, tap target `>= 44px`, safe-area `pb-[env(safe-area-inset-bottom)]`) berisi 4 item untuk customer/guest (**Beranda**, **Produk**, **Keranjang** + badge angka, **Pesanan** / **Masuk**) dan 5 item untuk admin (tambah **Admin**); tombol keluar / info akun diakses dari header ringkas di mobile atau popover akun. | Disetujui Kenzo |
| 5 | **Desktop Auto-Hide Header (`md:` ke atas)** | Header sticky menghilang halus ke atas (`-translate-y-full`) saat scroll ke bawah melewati threshold `64px` (delta `>= 8px`), dan langsung muncul kembali (`translate-y-0`) saat scroll ke atas, di posisi puncak (`scrollY <= 16`), atau saat popover/focus berada di dalam header. Menghormati `prefers-reduced-motion: reduce`. | Disetujui Kenzo |

---

## 2. Peta Fase & Dependensi (Mermaid)

```mermaid
flowchart TD
    F0["Fase 0: Fondasi shadcn/ui, Token Lamonte, Sonner, Dialog, & DevToolbar Off"] --> F1["Fase 1: Navbar UX (Mobile Bottom Dock, Desktop Auto-Hide, Icon Cart + Auth Popover)"]
    F1 --> F2["Fase 2: Redesign Beranda (Grid Vertikal Mobile) & Login dengan shadcn/ui"]
    F2 --> F3["Fase 3: Redesign Katalog, Detail Produk & Keranjang/Checkout dengan shadcn/ui"]
    F3 --> F4["Fase 4: Redesign Orders, Live Chat & Admin Panel + Verifikasi Akhir & Delivery Gate"]
```

---

## 3. Rincian Fase & Checklist Eksekusi

### [x] Fase 0 — Fondasi `shadcn/ui`, Token Lamonte, Sonner Toast, Dialog, & Astro Dev Toolbar Off
> Delegasi: tidak

- [x] Nonaktifkan Astro Dev Toolbar bawaan di `astro.config.mjs` (`devToolbar: { enabled: false }`).
- [x] Tambahkan path alias `"@/*": ["./src/*"]` di `tsconfig.json`.
- [x] Instal dependensi inti `shadcn/ui` untuk Astro + React 19 + Tailwind v4 via `bun add`: `clsx`, `tailwind-merge`, `class-variance-authority`, `tw-animate-css`, `lucide-react`, `sonner`, serta primitif Radix (`@radix-ui/react-slot`, `@radix-ui/react-dialog`, `@radix-ui/react-popover`, `@radix-ui/react-tabs`, `@radix-ui/react-checkbox`, `@radix-ui/react-label`, `@radix-ui/react-separator`) — diverifikasi kompatibel React 19 & Bun.
- [x] Buat `components.json` (`style: "new-york"`, `rsc: false`, `tsx: true`, `tailwind.css: "src/styles/global.css"`, `cssVariables: true`, aliases `@/*`) dan `src/lib/utils.ts` (`cn`).
- [x] Integrasikan CSS variables `shadcn/ui` (`--background`, `--foreground`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`, `--accent`, `--destructive`, `--border`, `--input`, `--ring`, `--radius`) di `src/styles/global.css` yang dipetakan langsung ke branding Lamonte (hijau `#15803d`, kuning `#facc15` / `#fefce8`, kanvas `#fafbf9`) sambil mempertahankan base `cursor: pointer`/`not-allowed`, `:focus-visible`, dan `prefers-reduced-motion: reduce`.
- [x] Tambahkan komponen `shadcn/ui` ke `src/components/ui/`: `button.tsx`, `card.tsx`, `badge.tsx`, `input.tsx`, `label.tsx`, `textarea.tsx`, `checkbox.tsx`, `tabs.tsx`, `dialog.tsx`, `popover.tsx`, `sonner.tsx`, `Alert.tsx`, `separator.tsx`, `table.tsx`.
- [x] Migrasikan wrapper notifikasi (`src/stores/toast.ts` + `src/components/ui/Toaster.tsx`) ke **shadcn/ui Sonner** (`top-right`, slide kanan, tombol close di dalam toast, ikon sejajar title) & tombol **Lihat Keranjang** di `ProductDetailPanel.tsx`.
- [x] Migrasikan `src/components/ui/ConfirmDialog.tsx` agar memakai `shadcn/ui` `Dialog` + `Button` serta memverifikasi `src/components/ui/ConfirmDialog.test.tsx`.
- [x] Verifikasi: `bun run test -- --run`, `bunx tsc --noEmit`, dan `bun run build`.

---

### [x] Fase 1 — Shell & Navbar UX Baru (Mobile Bottom Dock, Desktop Auto-Hide Header, & Ikon Keranjang Dekat `<AuthStatus />`)
> Delegasi: tidak

- [x] Buat `src/components/MobileDockNav.tsx` (tampil di `< md`, fixed bottom dock bergaya mobile e-commerce):
  - Ikon fungsional + label ringkas (`Beranda`, `Produk`, `Keranjang` dengan badge jumlah real-time dari `$cartItems`, `Pesanan` / `Masuk`, serta `Admin` khusus `role === "admin"`).
  - Status aktif hijau Lamonte (`aria-current="page"`), tap target `>= 44px`, safe-area inset bawah, dan tidak menghalangi konten halaman (beri padding bawah adaptif pada `body`/`footer` di mobile).
- [x] Perbarui `src/components/CartIconButton.tsx` untuk tampilan `md:` ke atas: tombol ikon keranjang berbasis `shadcn/ui` `Button` (`variant="ghost"`, `size="icon-lg"`) dengan badge angka kuning kontras di sudut atas, ditempatkan di sisi kanan berdekatan langsung dengan `<AuthStatus />`.
- [x] Migrasikan `src/components/UserMenuPopover.tsx` ke `shadcn/ui` `Popover` + `Button` + `Separator` + `Badge` (mempertahankan trigger nama user + ikon hamburger/menu di sisi kanan, serta akses akun ringkas di header mobile).
- [x] Implementasikan perilaku **Scroll Header** di `src/layouts/Layout.astro` untuk mobile + tablet/desktop:
  - Promo bar berada di normal flow (hanya muncul saat posisi scroll di puncak halaman).
  - Scroll ke bawah → `<header>` menghilang 1:1 mengikuti scroll layar tanpa animasi keluar terpisah; scroll ke atas → `<header>` muncul turun dengan animasi halus (`260ms`); logo Lamonte berada di tengah pada mobile.
  - Menghormati `prefers-reduced-motion: reduce` dan tetap terkunci saat popover terbuka / `:focus-within`.
- [x] Hapus `MobileNavMenu.tsx`, `MobileNavMenu.test.tsx`, & `CartBadge.tsx` (digantikan oleh `MobileDockNav.tsx` + `MobileDockNav.test.tsx` & `CartIconButton.tsx`) dan perbarui `UserMenuPopover.test.tsx`.
- [x] Verifikasi: `bun run test -- --run`, `bunx tsc --noEmit`, dan `bun run build`.

---

### [x] Fase 2 — Redesign Halaman Beranda (`/`) & Login (`/login`) dengan `shadcn/ui` + `antislop`
> Delegasi: tidak

- [x] Perbarui `src/pages/index.astro`:
  - Kembalikan section **Rekomendasi Produk Terlaris** agar di layar mobile/sempit tersusun vertikal ke bawah (`grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5`), menghapus scroll horizontal carousel (`overflow-x-auto snap-x`) dan utility `no-scrollbar` yang tidak lagi dipakai.
  - Gunakan komponen `shadcn/ui` (`Card`, `Badge`, `Button`/`buttonVariants`, `Alert`) untuk Hero Banner highlight card, kartu produk terlaris, dan 3 kartu promo/diskon.
  - Audit ulang hierarki visual, kontras WCAG AA, tap target 44px, dan zero AI slop (`antislop`).
- [x] Migrasikan `src/components/PromoCodeButton.tsx` ke `shadcn/ui` `Button` dengan feedback Sonner toast (animasi desktop kanan-ke-kanan, mobile turun-dari-atas & naik-ke-atas).
- [x] Migrasikan `src/pages/login.astro` dan `src/components/LoginForm.tsx` ke `shadcn/ui` (`Card`, `Input`, `Label`, Radix `Checkbox` di bawah input kata sandi, `Button` untuk submit & **Lanjutkan dengan Google**, `Separator`), dan pastikan `LoginForm.test.tsx` tetap **PASS**.
- [x] Revisi mobile dock akun: pindahkan `<AuthStatus />` mobile ke tab **Akun** (`User` icon) di `MobileDockNav` dengan panel di antara header & dock (tanpa header/close internal, **Keluar** berupa baris teks menu, menutup saat klik menu dock lain).
- [x] Verifikasi: `bun run test -- --run` (44/44), `bunx tsc --noEmit`, dan `bun run build`.

---

### [x] Fase 3 — Redesign Katalog Produk, Detail Produk & Keranjang/Checkout (`/products`, `/products/[slug]`, `/cart`)
> Delegasi: tidak

- [x] Migrasikan `src/components/products/ProductCard.tsx`, `ProductCatalog.tsx` (`shadcn/ui` `Select`), `PriceTierTable.tsx` (tanpa kolom Status + badge **Diterapkan**), dan `ProductDetailPanel.tsx` (`QuantityStepper`, tombol **Pesan Sekarang**, `Drawer` mobile/tab & `Sheet` desktop **"Berhasil ditambahkan"**) ke `shadcn/ui`.
- [x] Perbarui `src/components/ui/Pagination.tsx`, `StatusBadge.tsx`, `Alert.tsx`, serta tambahkan `select.tsx`, `drawer.tsx`, `sheet.tsx`, dan komponen reusable `QuantityStepper.tsx` (+ 2 unit test).
- [x] Migrasikan `src/components/cart/CartCheckoutView.tsx` ke `shadcn/ui` (`Card`, `Button`, `Checkbox` per item + **Pilih Semua**, `QuantityStepper`, ikon hapus `size-5` sejajar stepper di kanan bawah di bawah harga, **Ringkasan Belanja** tanpa textarea alamat, tombol **Lanjut ke Pembayaran**) + seragamkan format harga `Rp{price}` di seluruh halaman.
- [x] Perbarui & jalankan `ProductDetailPanel.test.tsx`, `CartCheckoutView.test.tsx`, `QuantityStepper.test.tsx`, `checkout-schema.test.ts`, & `format.test.ts` (semua **PASS**).
- [x] Verifikasi: `bun run test -- --run` (50/50), `bunx tsc --noEmit`, dan `bun run build`.

---

### [x] Fase 4 — Redesign Orders, Live Chat & Admin Panel (`/orders`, `/orders/[id]`, `/admin`) + Verifikasi Akhir & Delivery Gate
> Delegasi: tidak

- [x] Migrasikan `src/components/orders/OrderList.tsx`, `OrderDetailView.tsx`, `OrderCountdown.tsx`, dan `OrderChatPanel.tsx` ke `shadcn/ui` (`Card`, `Button`, `Badge`, `Table`, `Input`, `Separator`, `Alert`, `Dialog` via `ConfirmDialog`).
- [x] Migrasikan `src/components/admin/AdminDashboard.tsx` (memakai `shadcn/ui` `Tabs`), `StockAdjustmentForm.tsx`, `ProductPriceForm.tsx`, `CreateProductForm.tsx`, dan `SalesReportSection.tsx` ke `shadcn/ui` (`Card`, `Button`, `Input`, `Label`, `Checkbox`, `Table`, `Badge`, `Alert`, `Separator`).
- [x] Perbarui `docs/DESIGN-SYSTEM.md` (menambahkan dokumentasi komponen `shadcn/ui`, pemetaan token CSS variables Lamonte, alasan ikon R-04, serta pola Mobile Dock & Auto-Hide Header).
- [x] Jalankan verifikasi menyeluruh: `bun run test -- --run`, `bunx tsc --noEmit`, `bun run build`, dan jalankan **Full `antislop` Delivery Gate** (Blok 1–4) beserta checklist pengujian manual browser untuk Kenzo.

---

## 4. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Konflik Tailwind v4 CSS variables `shadcn/ui` vs palet Lamonte** | Warna tombol/kartu berubah jadi monokrom generik (kehilangan identitas kuning-hijau). | Petakan `--primary` langsung ke `#15803d`, `--secondary`/`--accent` ke tint kuning-hijau Lamonte, dan pertahankan token `--color-brand-*` eksplisit di `@theme inline`. |
| **Radix UI / `sonner` di React 19 + Vitest jsdom** | Warning hydration atau test komponen gagal saat merender portal `Dialog`/`Popover`/`Sonner`. | Uji tiap komponen (`ConfirmDialog.test.tsx`, `UserMenuPopover.test.tsx`, `toast.test.ts`, `MobileDockNav.test.tsx`) di jsdom segera pada Fase 0 & 1. |
| **Auto-Hide Header bentrok dengan Popover terbuka / fokus keyboard** | Header menghilang saat pengguna mengklik popover akun atau menavigasi dengan `Tab`. | Kunci header agar tetap terlihat (`translate-y-0`) saat `:focus-within`, saat `data-popover-open="true"`, atau saat `scrollY <= 16`. |
| **Bottom Dock menutupi tombol aksi terbawah / footer di mobile** | Tombol Checkout / Tambah ke Keranjang di layar kecil terhalang dock. | Tambahkan `pb-20 md:pb-0` pada footer/wrapper utama serta posisikan Sonner `Toaster` di atas tinggi dock pada layar mobile (`bottom-20 md:bottom-4`). |

---

## 5. Definition of Done (Global)

- [x] Astro Dev Toolbar bawaan nonaktif (`devToolbar: { enabled: false }`).
- [x] Mobile (`< md`) menampilkan bottom dock navigation berbasis ikon ala e-commerce dengan tap target `>= 44px` dan tanpa konten tertutup.
- [x] Tablet/Laptop/PC (`md:` ke atas) menampilkan auto-hide header on scroll (hilang ke atas saat scroll turun, muncul ke bawah saat scroll naik) dan ikon keranjang di dekat `<AuthStatus />`.
- [x] Section Rekomendasi Produk Terlaris di Beranda tersusun vertikal ke bawah pada layar mobile/sempit (bukan carousel horizontal).
- [x] Seluruh komponen utama (Button, Card, Badge, Input, Label, Textarea, Checkbox, Tabs, Dialog, Popover, Sonner Toast, Table, Alert, Separator, Pagination) menggunakan `shadcn/ui` bertema kuning-hijau Lamonte.
- [x] Seluruh halaman lulus Full `antislop` Delivery Gate (R-01 s.d. R-40, C-1 s.d. C-5), `bun run test -- --run`, `bunx tsc --noEmit`, dan `bun run build` **PASS**.
- [x] Dokumentasi `docs/DESIGN-SYSTEM.md`, `docs/PROJECT-STRUCTURE.md`, `.changelog/`, dan `laporan.md` sinkron.
