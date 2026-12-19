---
date: 2026-12-19
time: "08:45 WIB"
timezone: Asia/Jakarta
task: "Fase 3 PLANSHADCNUIUX — Redesign Katalog Produk, Detail Produk & Keranjang/Checkout dengan shadcn/ui"
prompt: "Eksekusi Fase 3 dari docs/plans/PLANSHADCNUIUX.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Memigrasikan seluruh komponen Katalog Produk (`/products`), Detail Produk (`/products/[slug]`), dan Keranjang/Checkout (`/cart`) beserta komponen bersama `StatusBadge` & `Pagination` ke primitif `shadcn/ui` bertema kuning-hijau Lamonte dengan filter `antislop`:
- **Komponen UI Bersama (`StatusBadge.tsx`, `Pagination.tsx`, `QuantityStepper.tsx`):** membangun `StatusBadge` di atas `shadcn/ui` `Badge` (`warning`/`greenSoft`/`muted`/`destructive`), `Pagination` di atas `Button` (`variant="outline"`, `ChevronLeft`/`ChevronRight` fungsional, tap target nyaman di mobile), serta mengekstrak `QuantityStepper.tsx` (+ 2 unit test) sebagai komponen stepper qty (`-/+`) reusable dengan input teks angka saja dan batasan `min`..`max` yang dipakai bersama di `/products/[slug]` dan `/cart` (`10:44 WIB`).
- **Katalog & Detail Produk (`ProductCard.tsx`, `ProductCatalog.tsx`, `PriceTierTable.tsx`, `ProductDetailPanel.tsx`, `src/pages/products/[slug].astro`, `src/components/ui/{select,drawer}.tsx`):**
  - Menambahkan komponen `shadcn/ui` `Select` (`@radix-ui/react-select@2.5.1`), `Drawer` (`vaul@1.1.2`), dan `Sheet` (`@radix-ui/react-dialog`) di `src/components/ui/{select,drawer,sheet}.tsx` (`09:49 WIB`).
  - Memperbarui `PriceTierTable.tsx`: menghapus kolom **Status** (2 kolom: Minimal Qty & Harga Satuan) dan menampilkan badge **Diterapkan** pada baris harga aktif (`09:41 WIB`).
  - Memperbarui `ProductDetailPanel.tsx` (+ 5 unit test): mengubah input stepper qty menjadi `type="text"` (`inputMode="numeric"`) dengan validasi angka saja, mengganti tombol inline **Lihat Keranjang** menjadi tombol **Pesan Sekarang** (langsung tambah ke keranjang & lanjut ke `/cart`), serta saat **Tambah ke Keranjang** diklik membuka `Drawer` pada mobile/tab (`< 1024px`) dan `Sheet` kanan pada laptop/PC (`>= 1024px`) berjudul **"Berhasil ditambahkan"** dengan tombol **Lihat Keranjang** (`/cart`) dan **Belanja Lagi** (`/products`) bersusun ke bawah (`10:09 WIB`).
  - Menghapus panah `←` dekoratif pada breadcrumb `src/pages/products/[slug].astro` (`antislop` R-08) dan memakai `buttonVariants`, `data-slot="card"`, & `Alert`.
- **Keranjang & Checkout (`CartCheckoutView.tsx`, `CartCheckoutView.test.tsx`, `checkout-schema.ts`, `checkout-schema.test.ts`, `cart.astro`, `checkbox.tsx`):**
  - Migrasi ke `Card`, `Button`, `Checkbox` (termasuk state `indeterminate`), `Input`, `Label`, `Separator`, `Alert`, dan `StatusBadge`; mengganti CTA generik empty state *"Jelajahi Produk"* menjadi *"Lihat Katalog Produk"* (`antislop` R-15).
  - Revisi `/cart` (`10:35 WIB`):
    1. Menempatkan tombol hapus berbentuk ikon (`Trash2`) sejajar dengan stepper qty (`-/+` input teks angka saja) di sisi kanan bawah tepat di bawah harga produk.
    2. Mengganti tombol kosongkan keranjang mandiri dengan sistem seleksi **checkbox** per item + **Pilih Semua** (mendukung `indeterminate`) untuk menghapus item terpilih (**Hapus Terpilih (N)**) atau mengosongkan seluruh keranjang (**Kosongkan Keranjang**) bila semua item dipilih.
    3. Menghapus `Textarea` alamat pengiriman dari form checkout `/cart` (karena data alamat akan dikelola di halaman akun) sehingga tersisa Kode Voucher, Kode Afiliasi, dan tombol submit, dengan fallback `DEFAULT_ACCOUNT_SHIPPING_ADDRESS` di `buildCheckoutPayload` agar kontrak `POST /api/orders/checkout` tetap berjalan normal (+ 2 unit test di `CartCheckoutView.test.tsx` dan pembaruan 3 unit test di `checkout-schema.test.ts`).
  - Revisi stepper reusable, copy checkout, ikon hapus, & format `Rp{price}` (`10:44`–`10:52 WIB`): memakai `QuantityStepper` bersama di `ProductDetailPanel.tsx` dan `CartCheckoutView.tsx`, mengganti judul card checkout menjadi **"Ringkasan Belanja"**, mengganti tombol submit menjadi **"Lanjut ke Pembayaran"**, menghilangkan deskripsi *"Diskon voucher dan total akhir dihitung langsung oleh server saat pesanan dibuat."*, memperbesar ikon hapus per item (`size-5`), serta menyeragamkan format harga lintas seluruh halaman dari `Rp {price}` menjadi `Rp{price}` (`formatIdr`, `index.astro`, `admin-schemas.ts`).

## File yang Berubah
- `[CREATED]` `src/components/ui/{select,drawer,sheet}.tsx` & `[MODIFIED]` `package.json`, `bun.lock`, `src/test/setup.ts` — Memasang `@radix-ui/react-select@2.5.1` & `vaul@1.1.2`, menambahkan primitif `shadcn/ui` `Select`, `Drawer`, & `Sheet`, serta polyfill `window.matchMedia` untuk jsdom (`09:49 WIB`).
- `[MODIFIED]` `src/components/products/{PriceTierTable,ProductDetailPanel,ProductDetailPanel.test}.tsx` — Hapus kolom Status + badge **Diterapkan**, input qty angka saja (`type="text"`), tombol **Pesan Sekarang**, `Drawer` (`< 1024px`) & `Sheet` (`>= 1024px`) **"Berhasil ditambahkan"** dengan tombol **Lihat Keranjang** (`/cart`) & **Belanja Lagi** (`/products`) tersusun ke bawah + 5 unit test (`10:09 WIB`).
- `[CREATED]` `src/components/ui/QuantityStepper.tsx` & `src/components/ui/QuantityStepper.test.tsx` — Komponen stepper qty (`-/+`) reusable (ukuran `sm`/`md`, input angka saja, clamp `min`..`max`) untuk `/products/[slug]` dan `/cart` + 2 unit test (`10:44 WIB`).
- `[MODIFIED]` `src/components/ui/StatusBadge.tsx` & `src/components/ui/Pagination.tsx` — Dibangun di atas `shadcn/ui` `Badge` & `Button`.
- `[MODIFIED]` `src/components/products/{ProductCard,ProductCatalog,PriceTierTable,ProductDetailPanel}.tsx` — Migrasi katalog, tabel tier grosir, dan detail produk ke `shadcn/ui`.
- `[MODIFIED]` `src/pages/products/[slug].astro` — Penyelarasan breadcrumb, 404 card, dan alert error ke `shadcn/ui` tanpa panah dekoratif.
- `[MODIFIED]` `src/lib/format.ts`, `src/lib/format.test.ts`, `src/pages/index.astro`, `src/lib/admin-schemas.ts`, `src/components/products/ProductDetailPanel.test.tsx` — Menyeragamkan format harga tanpa spasi setelah `Rp` (`Rp{price}`) di semua halaman + pembaruan unit test (`10:52 WIB`).
- `[MODIFIED]` `src/components/cart/CartCheckoutView.tsx`, `src/pages/cart.astro`, `src/lib/checkout-schema.ts`, `src/lib/checkout-schema.test.ts`, `src/components/ui/checkbox.tsx` & `[CREATED]` `src/components/cart/CartCheckoutView.test.tsx` — Migrasi keranjang & checkout ke `shadcn/ui`, integrasi `QuantityStepper`, penataan sejajar ikon hapus (`size-5`) + stepper qty di kanan bawah tepat di bawah harga, seleksi checkbox per item & **Pilih Semua** (**Hapus Terpilih** / **Kosongkan Keranjang**), judul **"Ringkasan Belanja"** tanpa deskripsi server + tombol **"Lanjut ke Pembayaran"**, penghapusan textarea alamat dari form checkout dengan fallback alamat akun sementara, + 2 unit test komponen (`10:52 WIB`).

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (16 file test, 50/50 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` `@astrojs/vercel`): **PASS** (26.02s, `Complete!`)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅` *(Approved 2026-12-19 10:54 WIB)*
