# Lamonte Frontend Pretest

Aplikasi web e-commerce **Lamonte** yang dibangun dengan **Astro 7 SSR** (Node standalone), **React 19 islands**, **Tailwind CSS v4**, dan arsitektur **BFF (Backend-for-Frontend)** menuju API backend Hono (`lamonte-backend-pretest`).

---

## Fitur Utama

- **Beranda Storefront & Branding Lamonte:** Hero banner dengan CTA belanja, daftar **Rekomendasi Produk Terlaris** (`?sort=bestseller`, horizontal scroll-snap carousel di mobile/tablet & grid 4 kolom di desktop), serta kartu informasi promo & salin kode voucher (`HEMAT10K`, `DISKON10`).
- **Katalog & Detail Produk (`/products`, `/products/[slug]`):** Pencarian nama/SKU (debounced), filter kategori dan Paket Usaha, pagination tersinkronisasi URL, tabel tier harga grosir dengan highlight tier aktif, serta validasi `minOrderQty` dan stok.
- **Keranjang & Checkout (`/cart`):** State keranjang berbasis Nanostores + persistensi `localStorage` (`lamonte_cart_v1`), estimasi harga grosir real-time, form checkout dengan validasi Zod v4 (alamat pengiriman, kode voucher, kode afiliasi), serta perhitungan harga final sepenuhnya dari backend.
- **Pesanan & Live Chat Realtime (`/orders`, `/orders/[id]`):** Daftar pesanan dengan filter status, detail pesanan lengkap dengan nama produk & countdown batas pembayaran, tombol **Batalkan Pesanan** dengan modal konfirmasi aksesibel (`ConfirmDialog`), dan **Live Chat per Order** menggunakan REST cursor pagination + WebSocket realtime dengan indikator baca (*read receipts*).
- **Panel Admin (`/admin`):** Dilindungi SSR khusus peran `admin` (`requireUser(Astro, ["admin"])`), menyediakan 3 tab: **Stok & Harga** (penyesuaian stok, perubahan harga dasar & tier grosir), **Tambah Produk** (auto-slug + tier dinamis), serta **Laporan Penjualan** (filter periode tanggal, preset cepat, KPI, dan Top 5 Produk Terlaris).
- **Autentikasi & Keamanan BFF (`/login`, `/api/*`):**
  - Login email & kata sandi (checkbox lihat kata sandi + countdown rate-limit `429`).
  - **Lanjutkan dengan Google** menggunakan alur penuh **Google OAuth 2.0 Authorization Code + PKCE (S256)** dan proteksi `state` anti-CSRF.
  - Token sesi disimpan secara eksklusif di cookie `httpOnly` (`lamonte_session`) tanpa pernah terekspos ke JavaScript browser; seluruh request `/api/*` melewati proteksi CSRF dan pemblokiran endpoint sensitif (`/api/webhooks`, `/api/cron`).
- **Navigasi Responsif & Notifikasi Global:** Menu hamburger full-screen (`100dvh`) di perangkat mobile, popover akun di tablet/desktop, serta notifikasi toast global lintas React islands.

---

## Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Framework & SSR** | Astro `7.5` (`output: "server"`, `@astrojs/node` standalone) |
| **UI Islands** | React `19.3`, Tailwind CSS `v4` (`@tailwindcss/vite`) |
| **Server & Client State** | TanStack Query `v5`, Nanostores (`@nanostores/react`) |
| **Form & Validasi** | React Hook Form `v7`, `@hookform/resolvers`, Zod `v4` |
| **Pengujian** | Vitest `v5`, Testing Library (`@testing-library/react`, `jest-dom`), `jsdom` |
| **Runtime & Package Manager** | Bun (`bun.lock`), Node.js `>=22.23.4`, TypeScript `7` |

---

## Prasyarat

- **Bun** (wajib digunakan sebagai package manager; jangan mencampur dengan `npm`/`yarn`/`pnpm`)
- **Node.js** `>= 22.23.4`
- **Backend API Lamonte** (`lamonte-backend-pretest`) aktif dan dapat diakses (default: `http://localhost:3001`)

---

## Instalasi & Menjalankan Secara Lokal

1. **Install dependensi**
   ```bash
   bun install
   ```

2. **Konfigurasi variabel lingkungan**
   Salin `.env.example` menjadi `.env` lalu sesuaikan nilainya:
   ```bash
   cp .env.example .env
   ```

3. **Jalankan server pengembangan**
   Pastikan backend Hono sudah berjalan di `API_URL`, lalu jalankan frontend:
   ```bash
   bun run dev
   ```
   Aplikasi akan tersedia di `http://localhost:4321`.

   > **Catatan background dev server:** Astro juga dapat dijalankan di latar belakang menggunakan `bun astro dev --background` (`status` / `logs` / `stop`).

---

## Variabel Lingkungan

| Variabel | Wajib | Default | Keterangan |
| :--- | :---: | :--- | :--- |
| `API_URL` | Ya | `http://localhost:3001` | Base URL backend Hono (digunakan oleh SSR, BFF proxy `/api/*`, dan Vite WS proxy `/ws`). |
| `GOOGLE_CLIENT_ID` | Opsional* | — | OAuth 2.0 Client ID dari Google Cloud Console (harus sama dengan `GOOGLE_CLIENT_ID` di backend). |
| `GOOGLE_CLIENT_SECRET` | Opsional* | — | OAuth 2.0 Client Secret dari Google Cloud Console. |
| `GOOGLE_REDIRECT_URI` | Opsional | `<origin>/api/auth/google/callback` | Override callback URL OAuth bila diperlukan di balik reverse proxy. |

*\*Wajib diisi hanya jika ingin mengaktifkan tombol **Lanjutkan dengan Google**.*

Contoh `.env`:

```env
API_URL=http://localhost:3001
GOOGLE_CLIENT_ID=<your-google-client-id>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<your-google-client-secret>
# GOOGLE_REDIRECT_URI=http://localhost:4321/api/auth/google/callback
```

Untuk mengaktifkan Google OAuth secara lokal, daftarkan `http://localhost:4321/api/auth/google/callback` pada **Authorized redirect URIs** di Google Cloud Console dan pastikan `GOOGLE_CLIENT_ID` yang sama juga dikonfigurasi di backend.

---

## Daftar Perintah

| Perintah | Kegunaan |
| :--- | :--- |
| `bun run dev` | Menjalankan dev server Astro di `http://localhost:4321` (dengan proxy `/ws` ke `API_URL`). |
| `bun run build` | Membangun bundle produksi SSR Node standalone ke direktori `./dist/`. |
| `bun run preview` | Menjalankan preview hasil build produksi secara lokal. |
| `bun run test -- --run` | Menjalankan seluruh unit & component test Vitest (sekali jalan). |
| `bun run test` | Menjalankan Vitest dalam mode watch. |
| `bunx tsc --noEmit` | Pemeriksaan tipe TypeScript secara menyeluruh. |
| `bun run check` | Menjalankan `astro check` *(catatan: `@astrojs/check@0.9.x` belum mendukung TypeScript `7.0`; gunakan `bunx tsc --noEmit` dan `bun run build` untuk verifikasi)*. |

---

## Peta Rute Utama

### Halaman SSR (`src/pages/`)
| Rute | Akses | Deskripsi |
| :--- | :--- | :--- |
| `/` | Publik | Beranda storefront (Hero Banner, produk terlaris, kartu promo). |
| `/products` | Publik | Katalog produk dengan pencarian, filter, & pagination. |
| `/products/[slug]` | Publik | Detail produk, tabel harga grosir, & aksi tambah keranjang. |
| `/cart` | Publik (checkout butuh login) | Keranjang belanja & form checkout pesanan. |
| `/login` | Guest only | Halaman masuk email/password & Google OAuth 2.0. |
| `/orders` | Login (`customer` / `admin`) | Daftar pesanan pengguna & filter status. |
| `/orders/[id]` | Login (pemilik / `admin`) | Detail pesanan, batalkan pesanan, & live chat realtime. |
| `/admin` | Khusus `admin` | Panel admin (manajemen stok & harga, tambah produk, laporan penjualan). |

### Endpoint BFF (`src/pages/api/`)
- `POST /api/auth/login` — Autentikasi email/password & penyimpanan sesi cookie `httpOnly`.
- `POST /api/auth/logout` — Menghapus cookie sesi dan redirect ke `/`.
- `GET /api/auth/google` & `GET /api/auth/google/callback` — Inisiasi & callback Google OAuth 2.0 PKCE.
- `ALL /api/[...path]` — Proxy terautentikasi ke backend `API_URL` dengan validasi CSRF & timeout 15 detik.

---

## Struktur Direktori Ringkas

```text
lamonte-frontend-pretest/
├── public/                 # Aset statis (favicon, lamonte-logo.jpeg)
├── src/
│   ├── components/         # Komponen Astro & React islands (admin, cart, orders, products, ui)
│   ├── layouts/            # Layout.astro (shell global, navbar responsif, Toaster, footer)
│   ├── lib/                # API client, auth BFF/OAuth, Zod schemas, TanStack Query helpers, pricing, WS
│   ├── pages/              # Halaman SSR & endpoint BFF (/api/*)
│   ├── stores/             # Nanostores (cart.ts, toast.ts)
│   ├── styles/             # Tailwind CSS v4 & @theme token Lamonte (global.css)
│   ├── test/               # Setup Vitest & @testing-library/jest-dom
│   ├── types/              # Kontrak tipe REST/WS backend (api.ts) & BFF (bff.ts)
│   └── middleware.ts       # Verifikasi sesi SSR (/api/auth/me)
├── docs/
│   ├── PROJECT-STRUCTURE.md # Peta arsitektur & daftar file lengkap
│   ├── DESIGN-SYSTEM.md     # Panduan token visual kuning-hijau Lamonte
│   └── plans/               # Dokumen rencana teknis
└── astro.config.mjs        # Konfigurasi Astro SSR, Node adapter, Tailwind, & proxy /ws
```

Lihat dokumentasi lengkap pada:
- [docs/PROJECT-STRUCTURE.md](docs/PROJECT-STRUCTURE.md) — Peta direktori lengkap dan batasan tanggung jawab modul.
- [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) — Token warna, tipografi, dan pola komponen UI Lamonte.

---

## Pengujian

Proyek ini dilengkapi pengujian unit dan komponen menggunakan **Vitest** dan **Testing Library** (mencakup kalkulasi tier harga grosir, formatter IDR, skema Zod checkout & admin, utilitas WebSocket chat, Google OAuth PKCE, store keranjang & toast, serta komponen UI interaktif).

```bash
bun run test -- --run
```
