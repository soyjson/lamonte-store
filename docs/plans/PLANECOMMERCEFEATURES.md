# PLANECOMMERCEFEATURES — Implementasi Fitur Products, Cart/Checkout, Orders, Live Chat, & Admin

> **Status:** COMPLETED ✅ (Approved by Kenzo — 2026-12-17 23:17 WIB)
> **Goal:** Membangun seluruh fitur inti e-commerce Lamonte (**Products**, **Cart & Checkout**, **Orders**, **Live Chat REST + WebSocket**, dan **Admin Stock & Sales Report**) sesuai kontrak `src/types/api.ts`, arsitektur BFF Astro 7 + React 19 islands + Tailwind CSS v4, serta menerapkan seluruh 6 project skills di `.agents/skills/`.
> **Mode:** BERTAHAP (dipilih Kenzo, 2026-12-17)
> **Aturan eksekusi (BERTAHAP):** 1 fase per iterasi → `IMPLEMENTED — AWAITING APPROVAL` → approve Kenzo (ceklis kotak) → tanya Kenzo apakah lanjut → lanjut ke fase berikutnya hanya bila diinstruksikan. Tanpa auto-commit.

---

## 0. Ringkasan Temuan & Baseline

- **Fondasi Eksisting:**
  - Astro 7.5 (`output: "server"`, `@astrojs/node` standalone) + React 19 + Tailwind CSS v4 (`@tailwindcss/vite`).
  - BFF Auth & Proxy aktif di `src/pages/api/auth/{login,logout}.ts` dan `src/pages/api/[...path].ts` (cookie `httpOnly` `lamonte_session`, CSRF guard `isCrossSite`, blokir `/api/webhooks` & `/api/cron`, auto-clear cookie saat 401).
  - SSR Middleware (`src/middleware.ts`) mengisi `Astro.locals.user` dan `Astro.locals.token`; guard halaman tersedia di `src/lib/guard.ts` (`requireUser(ctx, roles?)`).
  - Client helpers: `src/lib/api.ts` (universal SSR/browser), `src/lib/auth-api.ts` (auto-redirect login saat 401), `src/lib/query-client.ts`, `src/components/Providers.tsx`.
  - Paket sudah terpasang namun belum dipakai: `nanostores`, `@nanostores/react`, `@tanstack/react-query` (belum ada query fitur), `@testing-library/react`, `jsdom`.
- **Project Skills yang Diterapkan di Setiap Fase (`.agents/skills/`):**
  - `astro`: SSR pages, islands (`client:load`/`client:idle`), middleware/guards.
  - `vercel-react-best-practices`: Hindari waterfall, `rerender-*` optimization, ternary rendering, hoist static JSX.
  - `tanstack-query`: `queryOptions`, hierarchical `queryKey`, `signal` cancellation, targeted `invalidateQueries`.
  - `react-hook-form`: `defaultValues`, schema di luar render path, `useWatch` isolated, `setError` mapping server 400.
  - `zod-4`: API Zod v4 (`{ error: ... }`, `z.int()`, regex, trim/transform).
  - `vitest`: Unit test pure logic, schema Zod, store, dan komponen React dengan `jsdom`.

---

## 1. Keputusan Kunci yang Memerlukan Persetujuan

| # | Topik | Rekomendasi | Status |
|---|---|---|---|
| 1 | **Endpoint Backend Hono** | Terverifikasi dari `lamonte-backend-pretest`: `GET /api/products`, `GET /api/products/:slug`, `POST /api/orders/checkout`, `GET /api/orders`, `GET /api/orders/:id`, `GET /api/orders/:id/messages`, `POST /api/orders/:id/messages/read`, WS `/ws/orders/:id` (cookie `lamonte_session` + `Origin`), `PATCH /api/admin/products/:id/stock`, `GET /api/admin/reports/sales` — terpusat di `src/lib/endpoints.ts`. | Terverifikasi |
| 2 | **Cakupan Fitur** | Lengkap: Products, Cart (Nanostores + `localStorage`), Checkout, Orders, Live Chat (REST + WS), dan Admin (Stock + Sales Report). | Disetujui Kenzo |
| 3 | **Auth WebSocket Chat (`/ws/orders/:id`)** | Klien membuka same-origin `ws(s)://<host>/ws/orders/:id` (diproksi Vite `/ws` ke `API_URL`, cookie `lamonte_session` ikut otomatis). Jika server mengembalikan close code `1008`, redirect ke `/login?redirect=...`. | Disetujui Kenzo |

---

## 2. Peta Fase & Dependensi (Mermaid)

```mermaid
flowchart TD
    F0["Fase 0: Fondasi Shared, Pricing Tiers, Endpoints & Cart Store"] --> F1["Fase 1: Fitur Products (/products & /products/[slug])"]
    F1 --> F2["Fase 2: Fitur Cart, Checkout & Orders (/cart, /orders, /orders/[id])"]
    F2 --> F3["Fase 3: Live Chat per Order (REST + WebSocket)"]
    F3 --> F4["Fase 4: Fitur Admin (/admin: Stok & Laporan Penjualan) + Final Build"]
```

---

## 3. Rincian Fase & Checklist Eksekusi

### [x] Fase 0 — Fondasi Shared, Pricing Tiers, Endpoints & Cart Store
> Delegasi: tidak

- [x] Siapkan konfigurasi test `vitest.config.ts` (support environment `node` default + komentar/config `jsdom` untuk test komponen React bila diperlukan).
- [x] Buat `src/lib/endpoints.ts` sebagai SSOT path endpoint REST & WebSocket (`/api/products`, `/api/products/:slug`, `/api/orders`, `/api/orders/:id`, `/api/orders/:id/messages`, `/api/orders/:id/messages/read`, `/ws/orders/:id`, `/api/admin/products/:id/stock`, `/api/admin/reports/sales`).
- [x] Buat `src/lib/format.ts` (format mata uang IDR `formatIdr`, format tanggal/waktu lokal `formatDateTime`, label status order Bahasa Indonesia).
- [x] Buat `src/lib/pricing.ts` untuk kalkulasi harga satuan efektif dari `basePrice` dan `tiers` (`minQty` ascending), validasi `minOrderQty` & batas stok, serta estimasi subtotal keranjang (hanya estimasi UI; harga final tetap dari backend).
- [x] Buat `src/stores/cart.ts` berbasis `nanostores` (`atom`/`map`) dengan persistensi `localStorage` berversi (`lamonte_cart_v1`, SSR-safe), operasi `addToCart`, `updateCartQty`, `removeFromCart`, `clearCart`, serta proteksi stok & `minOrderQty`.
- [x] Buat komponen UI primitif bersama di `src/components/ui/`: `Alert.tsx`, `StatusBadge.tsx`, `Pagination.tsx` mengikuti token `docs/DESIGN-SYSTEM.md`.
- [x] Buat `src/components/CartBadge.tsx` (React island ringan membaca `cartStore` via `@nanostores/react`, hydration-safe tanpa flicker) dan pasang tautan `/cart` di `src/layouts/Layout.astro`.
- [x] Tulis unit test Vitest: `src/lib/format.test.ts`, `src/lib/pricing.test.ts`, `src/stores/cart.test.ts`.
- [x] Verifikasi: `bun run check` & `bun run test -- --run`.

---

### [x] Fase 1 — Fitur Products (`/products` & `/products/[slug]`)
> Delegasi: tidak

- [x] Buat `src/lib/products-query.ts` dengan `queryOptions` TanStack Query v5 (`productsListQueryOptions`, `productDetailQueryOptions`, query key hierarkis, `AbortSignal` forwarding).
- [x] Buat `src/pages/products/index.astro` (SSR prefetch halaman awal berdasarkan query string `?page=&limit=&category=&isPackage=&search=` dengan graceful error handling).
- [x] Buat `src/components/products/ProductCatalog.tsx` & `ProductCard.tsx` (dibungkus `Providers`):
  - Filter `search` (nama/SKU, debounced), `category`, `isPackage` (`all | true | false`), reset ke `page=1` saat filter berubah, sinkronisasi URL query params.
  - Menampilkan SKU, kategori, badge Paket, harga dasar + indikasi harga grosir terendah, `minOrderQty`, status stok (tersedia / habis), dan link ke `/products/[slug]`.
  - Tangani loading, empty state, error state + tombol coba lagi, dan pagination.
- [x] Buat `src/pages/products/[slug].astro` (SSR fetch detail produk; tangani 404 dengan tampilan tidak ditemukan yang rapi).
- [x] Buat `src/components/products/PriceTierTable.tsx` (highlight tier aktif berdasarkan qty yang sedang dipilih, angka `tabular-nums`).
- [x] Buat `src/components/products/ProductDetailPanel.tsx`:
  - Input kuantitas menghormati `minOrderQty` dan maks `stock` (nonaktifkan tambah keranjang jika `stock < minOrderQty` atau `!isActive`).
  - Menampilkan estimasi harga satuan aktif & subtotal real-time, lalu aksi "Tambah ke Keranjang" ke `cartStore` dengan feedback sukses.
- [x] Tulis test `src/components/products/ProductDetailPanel.test.tsx` (cek batas `minOrderQty`, tier price highlight, disabled saat stok kurang).
- [x] Verifikasi: `bun run check` & `bun run test -- --run`.

---

### [x] Fase 2 — Fitur Cart, Checkout & Orders (`/cart`, `/orders`, `/orders/[id]`)
> Delegasi: tidak

- [x] Buat `src/lib/checkout-schema.ts` menggunakan Zod v4:
  - `shippingAddress`: string trimmed 5–500 karakter.
  - `voucherCode`: opsional, bila diisi wajib cocok `^[A-Za-z0-9_-]{3,32}$`, dinormalisasi ke UPPERCASE.
  - `affiliateCode`: opsional, trimmed.
  - Pastikan payload `CheckoutRequest` **TIDAK pernah mengirim `unitPrice`** (hanya `{ productId, quantity }`).
- [x] Buat `src/lib/orders-query.ts` dengan `queryOptions` & mutation checkout memakai `authApi`:
  - `ordersListQueryOptions`, `orderDetailQueryOptions(id)`.
  - `submitCheckout` (`POST /api/orders/checkout`) + invalidasi `['orders']` dan `['products']`.
- [x] Buat `src/pages/cart.astro` (render `CartCheckoutView` + status login `Boolean(Astro.locals.user)`).
- [x] Buat `src/components/cart/CartCheckoutView.tsx` (dibungkus `Providers`, RHF + Zod v4):
  - Daftar item keranjang dari `cartStore`: ubah qty (hormat `minOrderQty` & `stock`), hapus item, estimasi harga grosir per item & total.
  - Jika belum login, tampilkan CTA ke `/login?redirect=/cart` tanpa menghapus isi keranjang.
  - Form checkout (`shippingAddress`, `voucherCode`, `affiliateCode`), handle error 400 (`fieldErrors`), 401 (auto-redirect), 409/422 (stok/voucher tidak valid), 429 (`Retry-After`).
  - Saat sukses: bersihkan keranjang (`clearCart()`) dan arahkan ke `/orders/<order.id>`.
- [x] Buat `src/pages/orders/index.astro` (guard `requireUser(Astro)`) & `src/components/orders/OrderList.tsx` (daftar pesanan: `orderNumber`, status badge, `totalAmount`, tanggal, link ke detail, filter status di klien, loading/empty/error states).
- [x] Buat `src/pages/orders/[id].astro` (guard `requireUser(Astro)`, validasi `id` integer positif → 404 jika invalid) & `src/components/orders/OrderDetailView.tsx` + `OrderCountdown.tsx`:
  - Header nomor pesanan, badge status, countdown deadline berbasis `Date.now()` bila `pending_payment` & belum lewat `expiresAt`.
  - Ringkasan alamat pengiriman, `affiliateCode`, `subtotal`, `discountAmount`, `totalAmount`, dan tabel `items` (`productId`, `quantity`, `unitPriceSnapshot`, `lineTotal`).
- [x] Tulis unit test `src/lib/checkout-schema.test.ts` (uji batas panjang alamat, normalisasi uppercase `voucherCode`, karakter ilegal, jaminan payload tanpa `unitPrice`).
- [x] Verifikasi: `bun run check` & `bun run test -- --run`.

---

### [x] Fase 3 — Live Chat per Order (REST Cursor Pagination + WebSocket)
> Delegasi: tidak

- [x] Buat `src/lib/chat-query.ts` menggunakan `authApi`:
  - `orderMessagesQueryOptions` (fetch halaman terbaru & cursor `beforeId`, limit 20).
  - `markMessagesRead(orderId)` (`POST /api/orders/:id/messages/read`).
- [x] Buat `src/lib/chat-ws.ts`:
  - Builder URL WS same-origin (`ws:` / `wss:` sesuai `location.protocol`) ke `/ws/orders/:id`.
  - Parser/type-guard aman untuk `WsServerFrame` (`connected | message | read | error`).
  - Helper deduplikasi & pengurutan pesan kronologis (REST returns terbaru dulu `id` menurun; tampilan chat kronologis menaik tanpa duplikat saat pesan WS & REST bertemu).
  - Helper reconnect exponential backoff terbatas; berhenti & panggil `redirectToLogin()` bila close code `1008` (`WS_CLOSE_POLICY_VIOLATION`).
  - Validasi pesan keluar sesuai kontrak (`trim`, 1–1000 karakter).
- [x] Buat `src/components/orders/OrderChatPanel.tsx`:
  - Menampilkan status koneksi (`Terhubung`, `Menyambungkan…`, `Terputus` + tombol sambungkan ulang).
  - Tombol "Muat pesan lebih lama" bila `hasMore === true` memakai `nextCursor`.
  - Membedakan bubble pesan sendiri (`senderId === currentUserId`) vs lawan bicara, indikator dibaca (`readAt` diperbarui live saat menerima frame `read`).
  - Memanggil `markMessagesRead` saat membuka chat / menerima pesan baru dari pihak lain saat tab aktif.
  - Form kirim pesan dengan validasi panjang 1–1000 karakter, disable saat offline/kosong, dan tampilan error frame `type: "error"`.
- [x] Pasang `OrderChatPanel` di `src/pages/orders/[id].astro` (passing `orderId` & `currentUserId` dari `Astro.locals.user.id`).
- [x] Tulis unit test `src/lib/chat-ws.test.ts` (uji parser frame valid/invalid, merge & dedupe pesan REST+WS, update `readAt` dari frame `read`, validasi panjang konten, handling `1008`).
- [x] Verifikasi: `bun run check` & `bun run test -- --run`.

---

### [x] Fase 4 — Fitur Admin (`/admin`: Stok & Laporan Penjualan) & Verifikasi Akhir
> Delegasi: tidak

- [x] Buat `src/lib/admin-schemas.ts` menggunakan Zod v4:
  - `stockAdjustmentSchema`: `delta` integer non-zero (`|delta| <= 1_000_000`), `reason` string trimmed 3–200 karakter.
  - `salesReportFilterSchema`: `from` & `to` opsional (`YYYY-MM-DD`), validasi `from <= to` bila keduanya diisi.
- [x] Buat `src/lib/admin-query.ts` dengan `queryOptions` & mutation helpers memakai `authApi` (otomatis redirect login bila 401):
  - Query daftar produk untuk manajemen stok (`/api/products?limit=50`).
  - Mutasi penyesuaian stok (`PATCH /api/admin/products/:id/stock`) + invalidasi cache produk.
  - Query laporan penjualan (`GET /api/admin/reports/sales?from=...&to=...`).
- [x] Buat `src/pages/admin/index.astro` dilindungi `requireUser(Astro, ["admin"])` di frontmatter SSR (non-login → redirect `/login?redirect=/admin`, non-admin → `403 Forbidden`).
- [x] Buat `src/components/admin/AdminDashboard.tsx` (dibungkus `Providers`) dengan navigasi tab bersih: **Manajemen Stok** & **Laporan Penjualan**.
- [x] Buat `src/components/admin/StockAdjustmentForm.tsx` (RHF + `zodResolver` Zod v4):
  - Pilih produk (atau aksi cepat per baris produk), input `delta` (+/- integer), input `reason`.
  - Mapping error 400 (`fieldErrors`) ke field RHF, error 403/409/422 ke alert form, serta ringkasan hasil mutasi (`previousStock → stock`).
- [x] Buat `src/components/admin/SalesReportSection.tsx`:
  - Filter periode tanggal `from` & `to` + preset cepat (7 hari, 30 hari, semua).
  - Kartu KPI (`totalRevenue` dalam IDR `tabular-nums`, `totalPaidOrders`, periode aktif).
  - Tabel **Top 5 Produk Terlaris** (`sku`, `name`, `quantitySold`, `revenue`) + empty/error/loading states.
- [x] Tulis unit test `src/lib/admin-schemas.test.ts` (uji `delta = 0`, `|delta| > 1_000_000`, desimal, `reason < 3`, rentang tanggal terbalik).
- [x] Verifikasi menyeluruh: `bunx tsc --noEmit`, `bun run test -- --run`, dan `bun run build` (`bun run check` / `astro check` terkendala upstream `@astrojs/check` vs TypeScript 7.0).

---

## 4. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Mismatch path endpoint backend Hono** | Request REST/WS mengembalikan 404 saat dijalankan terhadap backend lokal. | Semua path dipusatkan di `src/lib/endpoints.ts` sehingga penyesuaian cukup dilakukan di 1 berkas. |
| **Auth WebSocket `/ws/orders/:id` menolak cookie** | Koneksi WS gagal dengan close code `1008` jika backend mengharapkan query token bukan cookie. | Tangani `1008` dengan jelas di UI & log; desain `buildOrderChatWsUrl` terisolasi agar mudah ditambah token ticket BFF bila backend butuh. |
| **Hydration mismatch pada CartBadge (SSR vs `localStorage`)** | Warning React hydration atau badge berkedip angka salah. | Render initial count `0` saat SSR/mount awal, lalu sinkronkan dari `localStorage` di `useEffect`. |

---

## 5. Definition of Done (Global)

- [x] Halaman `/products`, `/products/[slug]`, `/cart`, `/orders`, `/orders/[id]` (+ Live Chat), dan `/admin` terimplementasi lengkap sesuai kontrak `src/types/api.ts`.
- [x] Seluruh proteksi akses SSR (`requireUser`) & browser (`authApi` 401 redirect) terpasang pada halaman dan mutasi terproteksi.
- [x] Checkout tidak pernah mengirim `unitPrice` dan seluruh kalkulasi harga final merujuk respons backend.
- [x] Seluruh 6 project skills di `.agents/skills/` diterapkan secara konsisten.
- [x] `bunx tsc --noEmit`, `bun run test -- --run` (43/43 Vitest), dan `bun run build` semuanya **PASS** tanpa error (`bun run check` / `astro check` belum mendukung TypeScript 7.0 di upstream).
- [x] Dokumentasi `.changelog/`, `laporan.md`, dan `docs/PROJECT-STRUCTURE.md` sinkron; checklist uji UI manual telah tersedia & disetujui Kenzo.
