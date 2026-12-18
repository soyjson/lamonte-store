# Design System — Lamonte Frontend Pretest

> **Status:** AKTIF — Selaras dengan branding Lamonte (`public/lamonte-logo.jpeg`: hijau daun & kuning citrus) pada Tailwind CSS v4 `@theme` di `src/styles/global.css`.

## 1. Arah Visual, Dial & Prinsip UI
- **Design Read:** Storefront & web app e-commerce grosir pakaian anak (reseller B2B & pembeli retail) Lamonte dengan bahasa visual retail hangat berbasis hijau daun dan kuning citrus.
- **Dial:** `ENERGY 2 / RHYTHM 2 / MOTION 1` (seimbang, komposisi bervariasi sesuai fungsi bagian, gerak fungsional pada hover/transisi saja dan berhenti saat `prefers-reduced-motion: reduce`).
- **Filter Aktif:** Project & global skill `antislop` (`.agents/skills/antislop/SKILL.md`) digunakan sebagai filter kualitas UI/copy (seluruh aturan R-01 s.d. R-40 dan Delivery Gate).
- **Framework Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) dengan `@theme` CSS-first di `src/styles/global.css`.
- **Estetika:** Kartu putih (`bg-white`) dengan border tipis `1px` di atas kanvas off-white hangat (`#FAFBF9`), tanpa glow orb dekoratif atau gradien neon.
- **Tema & Mode:** Light mode (Single Theme Lock, selaras kebutuhan keterbacaan katalog produk retail).

### Alasan Keputusan Visual Utama (R-31)
| Keputusan | Alasan 1 Baris |
| :--- | :--- |
| Palet `#15803d` + `#facc15` di atas `#fafbf9` | Diturunkan langsung dari logo resmi `public/lamonte-logo.jpeg` dengan kontras WCAG AA ≥ 4.5:1. |
| Font `Plus Jakarta Sans` + `tabular-nums` | Ramah dibaca untuk retail keluarga Indonesia sambil menjaga kolom harga grosir IDR tetap sejajar. |
| Hero 2 kolom (7:5) + carousel terlaris + 3 kartu promo | Menempatkan aksi belanja & produk #1 terlaris sebagai fokus utama, disusul produk terlaris geser-samping di mobile dan aksi salin kode voucher. |
| Radius bertingkat (`2xl`/`xl`/`lg`/`full`) | Membedakan hirarki wadah besar, kartu/tombol utama, input/tab, dan label status tanpa semua serba pil. |
| Elevation selektif (`shadow-xs`/`shadow-sm`) | Menandai kartu highlight hero & dialog tanpa membuat seluruh halaman mengambang. |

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
- **Focus Ring & Affordances:** `@layer base` menetapkan `cursor: pointer` pada seluruh elemen interaktif aktif, `cursor: not-allowed` saat nonaktif, indikator `:focus-visible` hijau (`2px solid`), serta penonaktifan gerak pada `@media (prefers-reduced-motion: reduce)`.

## 5. Komponen Primitif & Pola Interaksi
- **Header & Brand:** Top promo bar hijau + sticky header putih dengan logo gambar `/lamonte-logo.jpeg`, nav aktif (`bg-brand-green-soft text-brand-green`), dan `CartBadge` kuning.
- **Notifikasi Aksi:** Seluruh hasil submit/aksi ditampilkan melalui global **Toast** (`src/stores/toast.ts` + `src/components/ui/Toaster.tsx`) tanpa banner alert inline di dalam form.
- **Dialog Konfirmasi:** Aksi destruktif (seperti **Batalkan Pesanan**) memakai modal aksesibel `ConfirmDialog` (`role="dialog"`, `aria-modal`, Escape/backdrop close).
- **Promo Code:** `PromoCodeButton` menyalin kode voucher ke clipboard lalu menampilkan toast konfirmasi.
