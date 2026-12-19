# Struktur Proyek — Lamonte Frontend Pretest

Dokumen ini menjadi peta arsitektur dan pohon direktori aktual repositori. Wajib diperbarui setiap kali ada penambahan/penghapusan modul, rute, atau direktori utama.

## 1. Pohon Direktori Utama

```text
lamonte-frontend-pretest/
├── .agents/
│   ├── rules/
│   │   ├── project-architecture.md    # Stack terkunci, lapisan modul, & invarian keamanan
│   │   └── documentation-lifecycle.md # Aturan changelog, laporan, & sinkronisasi docs
│   └── skills/                        # Project-scoped skills (antislop, astro, react, tanstack-query, vitest, rhf, zod-4)
├── .changelog/                        # Entri log perubahan per tugas
├── docs/
│   ├── DESIGN-SYSTEM.md               # Token UI Lamonte, Design Read, Dial, & alasan keputusan (R-31)
│   ├── PROJECT-STRUCTURE.md           # Peta arsitektur & struktur direktori aktual
│   └── plans/                         # Rencana kerja teknis (PLAN*.md)
├── public/
│   ├── favicon.ico
│   ├── favicon.svg
│   ├── lamona.png                     # Foto profil chatbot Lamona pada live chat
│   └── lamonte-logo.jpeg              # Logo resmi brand Lamonte (header & footer)
├── src/
│   ├── components/
│   │   ├── admin/
│   │   │   ├── AdminDashboard.tsx     # Shell 3 tab Panel Admin (Stok & Harga, Tambah Produk, Laporan)
│   │   │   ├── CreateProductForm.tsx  # Form tambah produk baru + auto-slug & tier grosir
│   │   │   ├── ProductPriceForm.tsx   # Form perubahan basePrice & tier grosir per produk
│   │   │   ├── SalesReportSection.tsx # Filter periode, preset, KPI, & Top 5 Produk Terlaris
│   │   │   └── StockAdjustmentForm.tsx # Tabel produk, form penyesuaian stok, & panel harga
│   │   ├── cart/
│   │   │   ├── CartCheckoutView.tsx   # UI keranjang (checkbox seleksi, QuantityStepper) & Ringkasan Belanja (RHF + Zod v4)
│   │   │   └── CartCheckoutView.test.tsx # Unit test komponen CartCheckoutView
│   │   ├── orders/
│   │   │   ├── OrderCountdown.tsx     # Countdown batas pembayaran berbasis deadline (shadcn/ui Alert + Badge)
│   │   │   ├── OrderDetailView.tsx    # Detail pesanan (Bayar/Batal/Countdown khusus pemilik; admin read-only)
│   │   │   ├── OrderDetailView.test.tsx # Unit test hak akses pemilik vs admin read-only
│   │   │   └── OrderList.tsx          # Daftar pesanan + filter status (shadcn/ui Tabs tanpa outline klik)
│   │   ├── products/
│   │   │   ├── PriceTierTable.tsx     # Tabel tier harga grosir (2 kolom + badge Diterapkan pada tier aktif)
│   │   │   ├── ProductCard.tsx        # Kartu produk di katalog (shadcn/ui Card/Badge/Button)
│   │   │   ├── ProductCatalog.tsx     # Island katalog (Select tipe produk, debounce search, pagination)
│   │   │   ├── ProductDetailPanel.tsx # Panel detail produk (QuantityStepper, Pesan Sekarang, Drawer/Sheet keranjang)
│   │   │   └── ProductDetailPanel.test.tsx # Unit test komponen ProductDetailPanel (5 test)
│   │   ├── ui/
│   │   │   ├── Alert.tsx              # Banner feedback berbasis cva (AlertTitle, AlertDescription)
│   │   │   ├── ConfirmDialog.tsx      # Modal dialog konfirmasi berbasis shadcn/ui Dialog + Button
│   │   │   ├── ConfirmDialog.test.tsx # Unit test komponen ConfirmDialog
│   │   │   ├── Pagination.tsx         # Navigasi halaman aksesibel berbasis shadcn/ui Button
│   │   │   ├── QuantityStepper.tsx    # Komponen stepper qty (-/+) reusable (sm/md, input angka saja)
│   │   │   ├── QuantityStepper.test.tsx # Unit test komponen QuantityStepper
│   │   │   ├── StatusBadge.tsx        # Badge status umum & OrderStatusBadge berbasis shadcn/ui Badge
│   │   │   ├── Toaster.tsx            # Wrapper global SonnerToaster untuk Layout.astro
│   │   │   ├── badge.tsx              # Primitif shadcn/ui Badge (varian tema Lamonte)
│   │   │   ├── button.tsx             # Primitif shadcn/ui Button (cva + Radix Slot)
│   │   │   ├── card.tsx               # Primitif shadcn/ui Card
│   │   │   ├── checkbox.tsx           # Primitif shadcn/ui Checkbox (Radix, termasuk state indeterminate)
│   │   │   ├── dialog.tsx             # Primitif shadcn/ui Dialog (Radix)
│   │   │   ├── drawer.tsx             # Primitif shadcn/ui Drawer (vaul, mobile/tab)
│   │   │   ├── input.tsx              # Primitif shadcn/ui Input
│   │   │   ├── label.tsx              # Primitif shadcn/ui Label (Radix)
│   │   │   ├── popover.tsx            # Primitif shadcn/ui Popover (Radix)
│   │   │   ├── select.tsx             # Primitif shadcn/ui Select (Radix)
│   │   │   ├── separator.tsx          # Primitif shadcn/ui Separator (Radix)
│   │   │   ├── sheet.tsx              # Primitif shadcn/ui Sheet (Radix Dialog, desktop side panel)
│   │   │   ├── sonner.tsx             # Primitif shadcn/ui Sonner (top-right, slide responsif)
│   │   │   ├── table.tsx              # Primitif shadcn/ui Table
│   │   │   ├── tabs.tsx               # Primitif shadcn/ui Tabs (Radix)
│   │   │   └── textarea.tsx           # Primitif shadcn/ui Textarea
│   │   ├── AuthStatus.astro           # Status sesi (UserMenuPopover) & tombol Masuk (shadcn/ui Button)
│   │   ├── CartIconButton.tsx         # Tombol ikon keranjang + badge jumlah hydration-safe (md+)
│   │   ├── LamonaChatWidget.tsx       # Floating Live Chat global chatbot RAG "Lamona" kanan bawah semua halaman
│   │   ├── LamonaChatWidget.test.tsx  # Unit test komponen LamonaChatWidget
│   │   ├── LoginForm.tsx              # Form login React (RHF + Zod, checkbox sandi, lupa sandi, Google, daftar)
│   │   ├── LoginForm.test.tsx         # Unit test komponen LoginForm
│   │   ├── MobileDockNav.tsx          # Bottom dock seluler (4 menu + panel Akun di antara header & dock)
│   │   ├── MobileDockNav.test.tsx     # Unit test komponen MobileDockNav (3 test)
│   │   ├── PromoCodeButton.tsx        # Tombol salin kode voucher dengan notifikasi toast
│   │   ├── Providers.tsx              # QueryClientProvider wrapper untuk React islands
│   │   ├── RegisterForm.tsx           # Form daftar akun React (RHF + Zod v4, auto-login, Google OAuth, link masuk)
│   │   ├── RegisterForm.test.tsx      # Unit test komponen RegisterForm
│   │   ├── ResetPasswordForm.tsx      # Form kirim email & konfirmasi atur ulang kata sandi (/reset-password)
│   │   ├── ResetPasswordForm.test.tsx # Unit test komponen ResetPasswordForm
│   │   ├── UserMenuPopover.tsx        # Trigger nama user + hamburger & popover menu akun (shadcn/ui Popover)
│   │   └── UserMenuPopover.test.tsx   # Unit test komponen UserMenuPopover
│   ├── layouts/
│   │   └── Layout.astro               # Shell HTML utama, promo bar puncak, scroll header, MobileDockNav, Toaster, & footer
│   ├── lib/
│   │   ├── admin-query.ts             # TanStack Query options & mutasi admin (stok, harga, produk, laporan)
│   │   ├── admin-schemas.ts           # Skema Zod v4 penyesuaian stok, tambah produk, harga, & filter laporan
│   │   ├── admin-schemas.test.ts      # Unit test Vitest untuk admin-schemas.ts
│   │   ├── api.ts                     # Fetch client SSR/browser + kelas ApiError
│   │   ├── auth-api.ts                # Wrapper API browser dengan auto-redirect 401
│   │   ├── checkout-schema.ts         # Skema Zod v4 checkout & builder payload tanpa unitPrice
│   │   ├── checkout-schema.test.ts    # Unit test Vitest untuk checkout-schema.ts
│   │   ├── csrf.ts                    # Deteksi cross-site request (Sec-Fetch-Site / Origin)
│   │   ├── endpoints.ts               # SSOT registry path REST backend Lamonte (termasuk /api/assistant/chat)
│   │   ├── format.ts                  # Formatter IDR (Rp{price}), tanggal lokal, & metadata status order
│   │   ├── format.test.ts             # Unit test Vitest untuk format.ts
│   │   ├── google-oauth.ts            # Helper server Google OAuth 2.0 (PKCE S256, state, cookie httpOnly)
│   │   ├── google-oauth.test.ts       # Unit test Vitest untuk google-oauth.ts
│   │   ├── google-oauth-errors.ts     # Mapper pesan error Google OAuth (browser-safe)
│   │   ├── guard.ts                   # Helper SSR requireUser(ctx, roles?)
│   │   ├── http.ts                    # Helper Response JSON (cache-control: no-store)
│   │   ├── lamona-query.ts            # Helper API chat publik chatbot RAG Lamona (/api/assistant/chat)
│   │   ├── orders-query.ts            # TanStack Query options & mutasi checkout/cancel orders
│   │   ├── pricing.ts                 # Kalkulasi tier harga grosir & validasi kuantitas
│   │   ├── pricing.test.ts            # Unit test Vitest untuk pricing.ts
│   │   ├── products-query.ts          # TanStack Query options, lookup map, & URL query helper produk
│   │   ├── query-client.ts            # Factory/singleton QueryClient TanStack Query
│   │   ├── redirect.ts                # Sanitasi parameter ?redirect= (anti open-redirect)
│   │   ├── redirect.test.ts           # Unit test Vitest untuk safeRedirect
│   │   ├── session.ts                 # Manajemen cookie sesi httpOnly (lamonte_session)
│   │   └── utils.ts                   # Helper cn() (clsx + tailwind-merge) untuk shadcn/ui
│   ├── pages/
│   │   ├── admin/
│   │   │   └── index.astro            # Halaman SSR Panel Admin (/admin, requireUser(["admin"]))
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── google/
│   │   │   │   │   ├── callback.ts    # BFF GET /api/auth/google/callback (tukar code & set sesi)
│   │   │   │   │   └── index.ts       # BFF GET /api/auth/google (inisiasi PKCE + state)
│   │   │   │   ├── login.ts           # BFF POST /api/auth/login (simpan token di cookie)
│   │   │   │   ├── logout.ts          # BFF POST /api/auth/logout (hapus cookie, 303 /)
│   │   │   │   └── register.ts        # BFF POST /api/auth/register (daftar & auto-login cookie sesi)
│   │   │   └── [...path].ts           # Catch-all BFF proxy /api/* (CSRF, Bearer, blokir webhooks/cron)
│   │   ├── orders/
│   │   │   ├── index.astro            # Halaman SSR daftar pesanan (/orders, requireUser)
│   │   │   └── [order_number].astro   # Halaman SSR detail pesanan (/orders/[order_number], redirect 403 -> /orders)
│   │   ├── products/
│   │   │   ├── index.astro            # Halaman SSR katalog produk (/products)
│   │   │   └── [slug].astro           # Halaman SSR detail produk (/products/[slug])
│   │   ├── cart.astro                 # Halaman keranjang & checkout (/cart)
│   │   ├── index.astro                # Halaman beranda SSR (Hero Banner, grid vertikal terlaris, & promo shadcn/ui)
│   │   ├── login.astro                # Halaman login SSR ("Masuk ke Lamonte", guard login + oauth_error)
│   │   ├── register.astro             # Halaman daftar akun SSR ("Daftar Akun Lamonte", guard login)
│   │   └── reset-password.astro       # Halaman atur ulang kata sandi SSR (kirim tautan email & ?token=...)
│   ├── stores/
│   │   ├── cart.ts                    # Store keranjang Nanostores + persistensi localStorage v1
│   │   ├── cart.test.ts               # Unit test jsdom untuk cart store
│   │   ├── toast.ts                   # Store notifikasi toast global Nanostores (auto-dismiss & queue)
│   │   └── toast.test.ts              # Unit test Vitest untuk toast store
│   ├── styles/
│   │   └── global.css                 # Tailwind CSS v4, CSS variables shadcn/ui tema Lamonte, & animasi Sonner responsif
│   ├── test/
│   │   └── setup.ts                   # Setup global Vitest (@testing-library/jest-dom + polyfill ResizeObserver)
│   ├── types/
│   │   ├── api.ts                     # Kontrak tipe REST & WebSocket backend Hono Lamonte
│   │   └── bff.ts                     # Kontrak respons BFF (tanpa ekspos token)
│   ├── env.d.ts                       # Deklarasi App.Locals (user, token)
│   └── middleware.ts                  # Verifikasi sesi cookie via /api/auth/me untuk halaman non-/api/
├── .env.example                       # Contoh konfigurasi API_URL, Google OAuth, & PUBLIC_WS_URL
├── AGENTS.md                          # Portal indeks aturan & perintah proyek (≤ 45 baris)
├── README.md                          # Dokumentasi utama proyek & panduan deploy Vercel
├── astro.config.mjs                   # Konfigurasi Astro SSR, adapter @astrojs/vercel (maxDuration 30), React, Tailwind, proxy /ws dev
├── bun.lock                           # Lockfile resmi Bun
├── components.json                    # Konfigurasi shadcn/ui (new-york, Tailwind v4, alias @/*)
├── laporan.md                         # Ringkasan progres & checkpoint pengembangan
├── package.json                       # Manifest paket, skrip, & engines.node (24.x)
├── skills-lock.json                   # Lockfile project-scoped skills
├── tsconfig.json                      # Konfigurasi TypeScript strict (Astro + React JSX + Bun)
├── vercel.json                        # Konfigurasi deployment Vercel (Bun, Astro, & security headers)
└── vitest.config.ts                   # Konfigurasi Vitest 5 (dir ./src, restoreMocks)
```

## 2. Tanggung Jawab Modul & Batasan

| Path | Peran | Catatan / Batasan |
| :--- | :--- | :--- |
| `src/middleware.ts` | Memverifikasi cookie `lamonte_session` lewat `/api/auth/me` dan mengisi `Astro.locals.user` + `token`. | Melewati rute `/api/*` dan `/_*`; otomatis menghapus cookie bila menerima `401`. |
| `src/pages/api/*` | Lapisan BFF: autentikasi email/Google OAuth PKCE, penyimpanan token di cookie `httpOnly`, proteksi CSRF, dan proxy ke `API_URL`. | Memblokir `/api/webhooks` dan `/api/cron`; timeout upstream 15 detik. |
| `src/lib/*` | Utilitas inti lintas server/klien (`api`, `auth-api`, `endpoints`, `pricing`, `format`, `guard`, `csrf`, `session`, `redirect`, `google-oauth*`, query & schema fitur). | `api.ts` memanggil `API_URL` langsung di SSR dan same-origin di browser; `google-oauth.ts` hanya untuk server. |
| `src/stores/*` | State reaktif lintas React islands berbasis Nanostores (`cart.ts`, `toast.ts`). | SSR-safe; sinkronisasi `localStorage` hanya berjalan di sisi klien. |
| `src/components/*` | Komponen UI `.astro` dan React islands `.tsx` (`products`, `cart`, `orders`, `admin`, `ui`, navigasi responsif). | Gunakan `Providers.tsx` untuk island yang memakai TanStack Query. |
| `src/types/*` | Kontrak tipe TypeScript untuk backend Hono (`api.ts`) dan BFF (`bff.ts`). | Semua uang berupa integer IDR; tanggal ISO 8601; token tidak pernah masuk respons BFF. |
| `.agents/` & `docs/` | Aturan proyek, project skills, blueprint arsitektur, design system, dan rencana kerja. | Jaga sinkronisasi setiap kali struktur rute/modul berubah. |
