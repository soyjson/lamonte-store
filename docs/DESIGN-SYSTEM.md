# Design System — Lamonte Frontend Pretest

> **Status:** AKTIF — Selaras dengan branding Lamonte (`public/lamonte-logo.jpeg`: hijau daun & kuning citrus) pada Tailwind CSS v4 `@theme` di `src/styles/global.css`.

## 1. Arah Visual & Prinsip UI
- **Framework Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) dengan `@theme` CSS-first di `src/styles/global.css`.
- **Estetika:** Storefront e-commerce grosir & retail pakaian anak yang bersih, hangat, natural, dan mudah dipindai. Kartu putih (`bg-white`) dengan garis tipis `1px` di atas kanvas off-white (`#FAFBF9`), tanpa gradien neon atau dekorasi berlebihan.
- **Tema & Mode:** Light mode (Single Theme Lock).

## 2. Color Tokens (`@theme` di `src/styles/global.css`)
| Token | Nilai Hex | Penggunaan |
| :--- | :--- | :--- |
| `--color-brand-green` | `#15803d` | Primary CTA, tombol submit, tab aktif, link aksen, highlight harga grosir |
| `--color-brand-green-dark` | `#166534` | Hover state tombol primer (kontras ≥ 7:1 dengan teks putih) |
| `--color-brand-green-soft` | `#ecfdf5` | Tint lembut kartu produk satuan, header tabel, nav aktif, kartu KPI omzet |
| `--color-brand-green-border` | `#bbf7d0` | Border halus elemen bertema hijau |
| `--color-brand-yellow` | `#facc15` | Badge terlaris, badge jumlah keranjang, pill kode promo & tier grosir aktif |
| `--color-brand-yellow-warm` | `#d97706` | Aksen kuning hangat |
| `--color-brand-yellow-soft` | `#fefce8` | Permukaan hero banner, kartu voucher, header produk Paket Usaha, baris dipilih |
| `--color-brand-yellow-tint` | `#fef9c3` | Badge role pengguna & tag Paket Usaha |
| `--color-brand-yellow-border` | `#fde68a` | Border kartu promo & hero banner |
| `--color-surface` | `#fafbf9` | Latar utama halaman (`body`) |
| `--color-ink` | `#171d18` | Teks utama & heading |
| `--color-ink-muted` | `#525d54` | Subjudul, metadata SKU, label sekunder |

## 3. Tipografi & Skala
- **Font Family:** `Plus Jakarta Sans` (Google Fonts) dengan fallback `ui-sans-serif, system-ui`.
- **Skala Utama:**
  - Hero Display (`h1` Home): `text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight`
  - Page Heading (`h1`): `text-2xl font-extrabold tracking-tight`
  - Section Heading (`h2`): `text-xl` / `text-2xl font-bold`
  - Body / Form / Nav: `text-sm` (`font-semibold` untuk label & aksi)
  - Metadata / Badge / Caption: `text-xs` / `text-[11px]`
- **Numeric:** Seluruh nominal IDR (`formatIdr`), stok, qty, countdown, dan KPI wajib memakai `tabular-nums`.

## 4. Layout, Spacing & Radius
- **Container Lebar:** `mx-auto max-w-6xl px-4 sm:px-6` pada promo bar, header sticky, konten halaman, dan footer.
- **Radius:** `rounded-2xl` (hero banner, kartu login), `rounded-xl` (kartu produk, panel form, tombol CTA utama), `rounded-lg` (input, tab, tombol sekunder), `rounded-full` (pill badge).
- **Focus Ring:** Otomatis diterapkan di `@layer base` untuk `input`, `select`, `textarea` (`focus:border-brand-green focus:ring-2 focus:ring-brand-green/20`).

## 5. Komponen Primitif & Pola Interaksi
- **Header & Brand:** Top promo bar hijau + sticky header putih dengan logo gambar `/lamonte-logo.jpeg`, nav aktif (`bg-brand-green-soft text-brand-green`), dan `CartBadge` kuning.
- **Notifikasi Aksi:** Seluruh hasil submit/aksi ditampilkan melalui global **Toast** (`src/stores/toast.ts` + `src/components/ui/Toaster.tsx`) tanpa banner alert inline di dalam form.
- **Dialog Konfirmasi:** Aksi destruktif (seperti **Batalkan Pesanan**) memakai modal aksesibel `ConfirmDialog` (`role="dialog"`, `aria-modal`, Escape/backdrop close).
- **Promo Code:** `PromoCodeButton` menyalin kode voucher ke clipboard lalu menampilkan toast konfirmasi.
