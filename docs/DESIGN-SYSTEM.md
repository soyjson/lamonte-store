# Design System — Lamonte Frontend Pretest

> **Status:** AKTIF — Selaras dengan branding Lamonte (`public/lamonte-logo.jpeg`: hijau daun & kuning citrus) pada Tailwind CSS v4 `@theme` + komponen `shadcn/ui` (`new-york`, CSS variables) di `src/styles/global.css`.

## 1. Arah Visual, Dial & Prinsip UI
- **Design Read:** Storefront & web app e-commerce grosir pakaian anak (reseller B2B & pembeli retail) Lamonte dengan bahasa visual retail hangat berbasis hijau daun dan kuning citrus.
- **Dial:** `ENERGY 2 / RHYTHM 2 / MOTION 1` (seimbang, komposisi bervariasi sesuai fungsi bagian, gerak fungsional pada hover/transisi saja dan berhenti saat `prefers-reduced-motion: reduce`).
- **Filter Aktif:** Project & global skill `antislop` (`.agents/skills/antislop/SKILL.md`) digunakan sebagai filter kualitas UI/copy (seluruh aturan R-01 s.d. R-40, C-1 s.d. C-5, dan Delivery Gate).
- **Framework Styling & Komponen:** Tailwind CSS v4 (`@tailwindcss/vite`) dengan `@theme` CSS-first di `src/styles/global.css` + library komponen **`shadcn/ui`** (`components.json`, style `new-york`, Radix UI & `vaul` + `sonner`).
- **Estetika:** Kartu putih (`bg-card`) dengan border tipis `1px` di atas kanvas off-white hangat (`#FAFBF9`), tanpa glow orb dekoratif, eyebrow pill generik, atau gradien neon.
- **Tema & Mode:** Light mode (Single Theme Lock, selaras kebutuhan keterbacaan katalog produk retail).

### Alasan Keputusan Visual Utama (R-31)
| Keputusan | Alasan 1 Baris |
| :--- | :--- |
| Palet `#15803d` + `#facc15` di atas `#fafbf9` | Diturunkan langsung dari logo resmi `public/lamonte-logo.jpeg` dengan kontras WCAG AA ≥ 4.5:1. |
| Font `Plus Jakarta Sans` + `tabular-nums` | Ramah dibaca untuk retail keluarga Indonesia sambil menjaga kolom harga grosir IDR (`Rp{price}`) tetap sejajar. |
| Hero 2 kolom (7:5) + grid vertikal terlaris (`1/2/4` kolom) + 3 kartu promo | Menempatkan aksi belanja & produk #1 terlaris sebagai fokus utama, diikuti daftar produk terlaris yang mudah dipindai vertikal di mobile dan aksi salin voucher. |
| Radius bertingkat (`2xl`/`xl`/`lg`/`full`) | Membedakan hirarki wadah besar, kartu/tombol utama, input/tab, dan label status tanpa semua serba pil. |
| Elevation selektif (`shadow-xs`/`shadow-sm`) | Menandai kartu highlight hero, sheet/drawer, popover, & dialog tanpa membuat seluruh halaman mengambang. |

### Alasan Penggunaan Ikon (`antislop` R-04)
Seluruh ikon memakai `lucide-react` secara ketat untuk fungsi langsung (bukan dekorasi) dengan `aria-hidden="true"` dan label teks atau `aria-label` eksplisit:
- **Navigasi Dock & Header:** `Home` (Beranda), `Store` (Produk), `ShoppingCart` (Keranjang + badge angka), `User` (Akun), `Menu` (Trigger popover desktop), `ChevronDown` / `ChevronLeft` / `ChevronRight` (Select & Pagination).
- **Aksi E-Commerce, Transaksi & Live Chat Lamona:** `Minus`/`Plus` (`QuantityStepper` & tambah tier admin), `Trash2` (hapus item keranjang / tier grosir), `CheckCircle2` (konfirmasi berhasil ditambahkan pada Drawer/Sheet), `CreditCard` (tombol **Bayar Sekarang**), `Clock` (countdown batas bayar), `RefreshCw` / `RotateCcw` (muat ulang / reset chat), `MessageCircle` / `X` / `Send` (widget floating Live Chat **Lamona** kanan bawah).

## 2. Color Tokens & Pemetaan CSS Variables `shadcn/ui` (`src/styles/global.css`)
| Token | Nilai Hex | Pemetaan `shadcn/ui` & Penggunaan |
| :--- | :--- | :--- |
| `--color-brand-green` | `#15803d` | `--primary`, `--ring`: Primary CTA, tombol submit, tab aktif, checkbox aktif, link aksen |
| `--color-brand-green-dark` | `#166534` | Hover state tombol primer (kontras ≥ 7:1 dengan teks putih) |
| `--color-brand-green-soft` | `#ecfdf5` | `--accent`: Tint lembut kartu produk satuan, header tabel, nav aktif, kartu KPI omzet |
| `--color-brand-green-border` | `#bbf7d0` | Border halus elemen bertema hijau |
| `--color-brand-yellow` | `#facc15` | Badge terlaris, badge jumlah keranjang, pill kode promo & badge tier grosir aktif |
| `--color-brand-yellow-warm` | `#d97706` | Aksen kuning hangat |
| `--color-brand-yellow-soft` | `#fefce8` | `--secondary`: Permukaan hero banner, kartu voucher, header Paket Usaha, baris dipilih |
| `--color-brand-yellow-tint` | `#fef9c3` | Badge role pengguna & tag Paket Usaha |
| `--color-brand-yellow-border` | `#fde68a` | Border kartu promo & hero banner |
| `--color-surface` | `#fafbf9` | `--background`: Latar utama halaman (`body`) |
| `--color-ink` | `#171d18` | `--foreground`, `--card-foreground`: Teks utama & heading |
| `--color-ink-muted` | `#525d54` | `--muted-foreground`: Subjudul, metadata SKU, label sekunder |

## 3. Tipografi, Numeric & Format Harga
- **Font Family:** `Plus Jakarta Sans` (Google Fonts) dengan fallback `ui-sans-serif, system-ui`.
- **Skala Utama:**
  - Hero Display (`h1` Home): `text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight`
  - Page Heading (`h1`): `text-2xl font-extrabold tracking-tight`
  - Section Heading (`h2`): `text-xl` / `text-2xl font-bold`
  - Body / Form / Nav: `text-sm` (`font-semibold` untuk label & aksi)
  - Metadata / Badge / Caption: `text-xs` / `text-[11px]`
- **Format Harga & Numeric:** Seluruh nominal IDR diformat lewat `formatIdr()` tanpa spasi antara `Rp` dan nominal (`Rp50.000`, `Rp1.500.000`, `Rp0`), dan seluruh angka harga, stok, qty, countdown, serta KPI memakai `tabular-nums`.

## 4. Layout, Navigasi Responsif & Motion
- **Container Lebar:** `mx-auto max-w-6xl px-4 sm:px-6` pada promo bar, header, konten halaman, dan footer.
- **Scroll Header (Lintas Viewport):**
  - Top promo bar hijau berada di normal flow sehingga hanya tampil saat posisi scroll berada di puncak halaman.
  - `<header>` putih dengan logo `/lamonte-logo.jpeg` (`350×92`, `draggable="false"`, rata tengah di mobile `< md`, rata kiri di `md+`) menghilang 1:1 mengikuti scroll ke bawah tanpa animasi terpisah, dan muncul turun dengan animasi `260ms` saat pengguna scroll ke atas (terkunci terlihat saat `:focus-within` atau popover terbuka).
  - Pada `md+`, tombol ikon keranjang (`CartIconButton`) ditempatkan di sisi kanan tepat di sebelah `<AuthStatus />` (`UserMenuPopover`).
- **Mobile Bottom Dock (`< md`):** Fixed bottom dock (`MobileDockNav.tsx`, `z-40`, tap target `>= 44px`, safe-area bawah) berisi 4 menu: **Beranda**, **Produk**, **Keranjang** (+ badge angka), dan **Akun** (membuka panel akun di antara header & dock berisi **Pesanan**, **Admin** khusus role admin, dan **Keluar** berupa baris teks menu; menutup saat klik menu dock lain atau `Escape`).
- **Astro Dev Toolbar:** Dinonaktifkan (`devToolbar: { enabled: false }`) di `astro.config.mjs` agar tidak tumpang tindih dengan Mobile Bottom Dock.
- **Focus Ring & Reduced Motion:** `@layer base` menetapkan `cursor: pointer` pada elemen interaktif aktif, `cursor: not-allowed` saat nonaktif, indikator `:focus-visible` hijau (`2px solid`), serta penonaktifan gerak pada `@media (prefers-reduced-motion: reduce)`.

## 5. Peta Komponen `shadcn/ui` & Pola Interaksi
- **Primitif `src/components/ui/`:** `button.tsx`, `card.tsx`, `badge.tsx`, `input.tsx`, `label.tsx`, `textarea.tsx`, `checkbox.tsx` (termasuk `indeterminate`), `select.tsx`, `tabs.tsx`, `dialog.tsx`, `drawer.tsx` (`vaul`), `sheet.tsx`, `popover.tsx`, `sonner.tsx`, `separator.tsx`, `table.tsx`, `Alert.tsx`, `Pagination.tsx`, `StatusBadge.tsx`, `ConfirmDialog.tsx`, `QuantityStepper.tsx`, `Toaster.tsx`.
- **Notifikasi Toast (`Sonner`):** Seluruh hasil aksi/submit ditampilkan lewat `src/stores/toast.ts` -> `SonnerToaster` di posisi `top-right`, tombol close di dalam toast, ikon sejajar baris title, slide masuk/keluar dari kanan di desktop (`>= 768px`) dan turun-dari-atas / naik-ke-atas di mobile (`< 768px`).
- **Feedback Tambah Keranjang (`/products/[slug]`):** Mengklik **Tambah ke Keranjang** membuka `Drawer` di mobile/tablet (`< 1024px`) dan `Sheet` kanan di laptop/PC (`>= 1024px`) berjudul **"Berhasil ditambahkan"** dengan tombol vertikal **Lihat Keranjang** (`/cart`) dan **Belanja Lagi** (`/products`).
- **Dialog Konfirmasi:** Aksi destruktif (seperti **Batalkan Pesanan**) memakai `ConfirmDialog` berbasis Radix `Dialog` + `Button`.
- **Stepper Kuantitas Reusable:** `QuantityStepper` dipakai bersama di `/products/[slug]` (`size="md"`) dan `/cart` (`size="sm"`) dengan input teks angka saja (`inputMode="numeric"`) dan pembatasan rentang `min`..`max`.
- **Widget Live Chat Global "Lamona" (RAG):** Tombol melayang kanan bawah (`LamonaChatWidget.tsx` di `Layout.astro`, `bottom-20 right-4 md:bottom-6 md:right-6`, aman di atas `MobileDockNav`); saat dibuka tampil **layar penuh bergaya aplikasi chat** pada mobile (`< md`, `fixed inset-0`, tombol kembali `ChevronLeft`, input menempel bawah dengan safe-area) dan panel kanan bawah pada `md+` untuk tanya katalog produk, harga grosir, Paket Usaha, dan promo Lamonte via `POST /api/assistant/chat`, lengkap dengan quick-prompt chips, link rujukan produk, dan riwayat ringan di `sessionStorage`.
