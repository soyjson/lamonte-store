# PLANLAMONAORDERS — Perbaikan `/orders`, Route `/orders/[order_number]`, Hak Akses Pembayaran & Chatbot RAG Lamona

> **Status:** COMPLETED
> **Goal:** Memperbaiki UX tab `/orders` (tanpa ring/outline saat diklik), memigrasikan rute detail pesanan ke `/orders/[order_number]` dengan hak akses pembayaran ketat khusus pemilik pesanan (Admin read-only tanpa tombol bayar/batal/countdown), menghapus fitur chat per-pesanan, dan menghadirkan fitur Live Chat global di kanan bawah semua halaman bersama chatbot **Lamona** berbasis **Retrieval-Augmented Generation (RAG)** dengan Google Gemini API + fallback lokal.
> **Mode:** BERTAHAP (dipilih Kenzo, 2026-12-19)
> **Aturan eksekusi (BERTAHAP):** 1 fase per iterasi → `IMPLEMENTED — AWAITING APPROVAL` → approve Kenzo (ceklis kotak) → tanya Kenzo apakah lanjut → lanjut ke fase berikutnya hanya bila diinstruksikan. Tanpa auto-commit.

---

## 0. Ringkasan Temuan & Baseline

- **Tab `/orders` (`src/styles/global.css` + `src/components/orders/OrderList.tsx`):** Aturan global `[role="tab"]:focus-visible` dan fokus programatik Radix `Tabs` menampilkan outline hijau saat tab diklik.
- **Route & Hak Akses Pesanan (`lamonte-backend-pretest/src/routes/orders.ts` & `lamonte-frontend-pretest/src/pages/orders/[id].astro`):**
  - Saat ini backend hanya menerima numeric `:id` pada `GET /api/orders/:id` dan `POST /api/orders/:id/cancel` (padahal `orders.orderNumber` sudah `UNIQUE` dengan format `LMT-<timestamp>-<8HEX>`).
  - `POST /api/orders/:id/cancel` masih mengizinkan `user.role === "admin"` membatalkan pesanan milik user lain, dan belum ada endpoint `POST /api/orders/:identifier/pay` khusus pemilik pesanan.
  - Frontend masih memakai rute `/orders/[id]`, menampilkan `OrderCountdown` & tombol aksi ke semua viewer termasuk admin, dan masih memuat `OrderChatPanel`.
- **Chatbot RAG "Lamona":**
  - Backend belum memiliki modul RAG, knowledge base Lamonte, ataupun integrasi `GEMINI_API_KEY`.
  - Frontend memakai `MobileDockNav` (`bottom-0`) pada `< md`, sehingga tombol melayang chat kanan bawah perlu diposisikan aman di atas dock pada mobile (`bottom-20 right-4 md:bottom-6 md:right-6`).

---

## 1. Keputusan Kunci yang Disetujui Kenzo

| # | Topik | Keputusan | Status |
|---|---|---|---|
| 1 | **Mesin RAG Chatbot "Lamona"** | Google Gemini API (`GEMINI_API_KEY`, default `gemini-2.5-flash`) + Retrieval live katalog produk, tier grosir, voucher aktif, & knowledge base Lamonte, dengan fallback lokal terstruktur bila API key belum diisi atau gangguan. | Disetujui Kenzo |
| 2 | **Cakupan `/orders/[order_number]` & Hak Akses** | Ubah Frontend + Backend: dukung `:order_number` (backward-compatible numeric `:id`), tambah tombol & endpoint **Bayar Sekarang** + **Countdown** + **Batalkan Pesanan** khusus pemilik pesanan (`order.userId === user.id`); Admin hanya melihat detail pesanan (read-only). | Disetujui Kenzo |
| 3 | **Mode Eksekusi** | **BERTAHAP** — 1 fase per iterasi, tunggu approval Kenzo di tiap fase. | Disetujui Kenzo |

---

## 2. Peta Fase & Dependensi (Mermaid)

```mermaid
flowchart TD
    F1["Fase 1: Perbaikan Tab /orders, Route /orders/[order_number], Hak Akses Pembayaran (Backend + Frontend) & Hapus OrderChatPanel"] --> F2["Fase 2: Backend RAG Engine & Endpoint Chatbot Lamona (Gemini API + Retrieval Live + Fallback)"]
    F2 --> F3["Fase 3: Frontend Floating Live Chat Lamona (Kanan Bawah Semua Halaman), Pembersihan Order Chat Lama & Sinkronisasi Docs"]
```

---

## 3. Rincian Fase & Checklist Eksekusi

### [x] Fase 1 — Perbaikan Tab `/orders`, Route `/orders/[order_number]`, & Hak Akses Pembayaran (Backend + Frontend)
> Delegasi: tidak

- [x] **Backend (`lamonte-backend-pretest`):**
  - [x] Buat helper lookup order di `src/routes/orders.ts` yang menerima `orderNumber` (`LMT-...`) maupun numeric `id` (tetap backward-compatible untuk test & caller lama).
  - [x] Perbarui `GET /api/orders/:id` agar memakai lookup `:identifier` dengan guard akses ketat: hanya pemilik pesanan (`order.userId === user.userId`) atau `admin`; user lain dikembalikan `403 Forbidden`.
  - [x] Perbarui `POST /api/orders/:id/cancel` agar menerima `:identifier` (`orderNumber` / `id`) dan **hanya mengizinkan pemilik pesanan** (`existing.userId === user.userId`; admin non-pemilik menerima `403 Forbidden`).
  - [x] Tambahkan `POST /api/orders/:id/pay` khusus **pemilik pesanan** (`existing.userId === user.userId`, bukan admin): validasi status `pending_payment` dan belum melewati `expiresAt`, ubah atomic ke `paid` + `paidAt`, catat komisi afiliasi (jika ada), dan tulis outbox event `ORDER_PAID`.
  - [x] Tambahkan/perbarui test backend (`bun test` & `bun run typecheck`).
- [x] **Frontend (`lamonte-frontend-pretest`):**
  - [x] Perbaiki `src/components/orders/OrderList.tsx` agar tab filter status tidak menampilkan ring/outline saat diklik, dan arahkan semua tautan detail ke `/orders/${encodeURIComponent(order.orderNumber)}`.
  - [x] Perbarui `src/components/cart/CartCheckoutView.tsx` agar setelah checkout berhasil mengalihkan ke `/orders/${encodeURIComponent(res.data.orderNumber)}`.
  - [x] Ganti `src/pages/orders/[id].astro` menjadi `src/pages/orders/[order_number].astro` (validasi parameter `order_number`, teruskan `currentUserId={user.id}` ke `OrderDetailView`, redirect otomatis `403` ke `/orders`, dan **hapus `<OrderChatPanel />`** dari halaman detail pesanan).
  - [x] Perbarui `src/lib/endpoints.ts` & `src/lib/orders-query.ts` untuk `detail(orderNumber)`, `pay(orderNumber)`, dan `cancel(orderNumber)`.
  - [x] Perbarui `src/components/orders/OrderDetailView.tsx`:
    - [x] Hitung `isOrderOwner = order.userId === currentUserId`.
    - [x] Tampilkan `OrderCountdown`, tombol **Bayar Sekarang** (+ `ConfirmDialog` konfirmasi pembayaran), dan tombol **Batalkan Pesanan** (+ `ConfirmDialog` konfirmasi batal) **HANYA** bila `isOrderOwner && order.status === "pending_payment"`.
    - [x] Untuk Admin non-pemilik (`!isOrderOwner`), tampilkan tampilan detail pesanan **read-only** tanpa fitur pembayaran maupun countdown.
  - [x] Tambahkan unit test `src/components/orders/OrderDetailView.test.tsx` (verifikasi pemilik vs admin read-only) & verifikasi `bun run test -- --run`, `bunx tsc --noEmit`, dan `bun run build`.

---

### [x] Fase 2 — Backend RAG Engine & Endpoint Chatbot "Lamona" (`lamonte-backend-pretest`)
> Delegasi: tidak

- [x] Buat knowledge base Lamonte (`src/lib/lamona-kb.ts`) berisi informasi resmi tentang Lamonte (profil konveksi & grosir pakaian anak, aturan harga grosir bertingkat, Paket Usaha reseller, alur belanja/checkout/pembayaran/batas bayar 24 jam, dan panduan penggunaan voucher).
- [x] Buat modul RAG engine (`src/lib/lamona-rag.ts`):
  - [x] **Retrieval Live:** tarik data produk aktif beserta `productPriceTiers` dan voucher aktif dari PostgreSQL, gabungkan dengan chunk knowledge base Lamonte.
  - [x] **Scoring & Grounding:** tokenisasi Bahasa Indonesia (tahan typo ringan/stopword) + lexical/BM25 scoring untuk memilih top-K konteks relevan (produk, tier harga, stok, promo, FAQ) serta menyusun daftar `sources` (termasuk link produk `/products/{slug}`).
  - [x] **Generasi Jawaban via Google Gemini API:** panggil Gemini REST API (`GEMINI_API_KEY`, default `gemini-2.5-flash` lewat `GEMINI_MODEL`) dengan system prompt ketat berpersona **Lamona**, grounded pada konteks hasil retrieval, format harga `Rp{price}`, tanpa halusinasi produk/harga di luar data.
  - [x] **Fallback Deterministik:** bila `GEMINI_API_KEY` kosong atau Gemini timeout/error, susun jawaban natural berbasis konteks hasil retrieval sehingga chatbot tetap responsif dan akurat.
- [x] Buat route `POST /api/assistant/chat` di `src/routes/assistant.ts` (validasi Zod `message` 1–500 karakter + `history` maks 8 pesan terakhir, rate limit ringan per IP, dapat diakses publik tanpa login) dan daftarkan di `src/app.ts`.
- [x] Tambahkan `GEMINI_API_KEY` & `GEMINI_MODEL` ke `lamonte-backend-pretest/.env.example`.
- [x] Tambahkan unit test backend `src/lib/lamona-rag.test.ts` (`tests/lamona-rag.test.ts`) & verifikasi `bun test` + `bun run typecheck`.

---

### [x] Fase 3 — Widget Live Chat Global "Lamona" (Kanan Bawah Semua Halaman), Pembersihan Order Chat Lama & Sinkronisasi Docs (`lamonte-frontend-pretest`)
> Delegasi: tidak

- [x] Tambahkan tipe `LamonaChatMessage`, `LamonaSource`, `LamonaChatRequest`, `LamonaChatResponse` di `src/types/api.ts`, endpoint `endpoints.assistant.chat` di `src/lib/endpoints.ts`, dan helper `src/lib/lamona-query.ts`.
- [x] Buat komponen `src/components/LamonaChatWidget.tsx` dengan `shadcn/ui` (`Button`, `Textarea`, `Label`) + filter `antislop`:
  - [x] Tombol floating kanan bawah pada semua halaman (`fixed bottom-20 right-4 z-40 md:bottom-6 md:right-6`, aman di atas `MobileDockNav` pada mobile, tap target `>= 48px`, ikon fungsional `MessageCircle` / `X`).
  - [x] Tampilan layar penuh bergaya aplikasi chat di mobile (`< md`, `fixed inset-0`, tombol kembali `ChevronLeft`, bukan dialog) dan panel kanan bawah di `md+`, dengan identitas **Lamona**, sapaan awal, chip pertanyaan cepat, link rujukan produk `/products/[slug]`, truncate pada placeholder input, tombol reset, dan simpan sesi `sessionStorage`.
- [x] Pasang `<LamonaChatWidget client:load />` di `src/layouts/Layout.astro` agar tersedia di seluruh halaman.
- [x] Hapus file chat per-pesanan lama yang tidak lagi dipakai di frontend (`OrderChatPanel.tsx`, `chat-query.ts`, `chat-ws.ts`, `chat-ws.test.ts`) tanpa merusak test lain.
- [x] Tambahkan unit test komponen `src/components/LamonaChatWidget.test.tsx`.
- [x] Perbarui `docs/PROJECT-STRUCTURE.md`, `docs/DESIGN-SYSTEM.md`, `.changelog/`, dan `laporan.md`.
- [x] Jalankan verifikasi penuh (`bun run test -- --run`, `bunx tsc --noEmit`, `bun run build`) & **Full `antislop` Delivery Gate**.

---

## 4. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Pengguna belum mengisi `GEMINI_API_KEY` di `.env` / Vercel** | Chatbot Lamona error 500 jika bergantung penuh pada API key eksternal. | Sediakan fallback deterministik grounded langsung dari hasil retrieval produk, voucher, & FAQ Lamonte bila `GEMINI_API_KEY` tidak ada atau gagal dipanggil. |
| **Admin mencoba akses endpoint bayar/batal langsung via API** | Pembatasan hanya di UI tidak cukup (bypass lewat `curl`/DevTools). | Terapkan validasi `existing.userId === user.userId` langsung di backend `POST /api/orders/:id/pay` dan `POST /api/orders/:id/cancel` (admin non-pemilik mendapat `403`). |
| **Test/caller backend lama memakai numeric `:id` di `/api/orders/:id`** | Breaking change pada test backend eksisting. | Buat resolver `:identifier` menerima baik `LMT-...` (`orderNumber`) maupun integer positif (`id`). |
| **Tombol floating chat kanan bawah bertabrakan dengan `MobileDockNav`** | Sulit diklik atau menutupi tab Akun di layar mobile. | Posisikan tombol pada `bottom-20 right-4` di mobile (`< md`) dan `bottom-6 right-6` di desktop (`md+`), serta panel chat responsif tidak melebihi tinggi viewport. |

---

## 5. Definition of Done (Global)

- [x] Tab filter status pada `/orders` tidak lagi menampilkan ring/outline saat diklik.
- [x] Seluruh navigasi detail pesanan memakai `/orders/[order_number]` (checkout redirect, daftar pesanan, dan halaman detail SSR).
- [x] Halaman `/orders/[order_number]` hanya dapat diakses pemilik pesanan & admin (non-pemilik dialihkan ke `/orders`); fitur pembayaran (**Bayar Sekarang**, **Batalkan Pesanan**, & **OrderCountdown**) hanya tampil dan dapat dieksekusi oleh pemilik pesanan, sedangkan admin hanya melihat detail pesanan (read-only).
- [x] Fitur chat per-pesanan dihapus dan digantikan oleh widget Live Chat global **Lamona (RAG)** di kanan bawah semua halaman (layar penuh di mobile).
- [x] Seluruh test backend & frontend, `tsc --noEmit`, `astro build`, dan audit `antislop` berstatus **PASS**.
- [x] Dokumentasi `docs/PROJECT-STRUCTURE.md`, `docs/DESIGN-SYSTEM.md`, `.changelog/`, dan `laporan.md` tersinkronisasi.
