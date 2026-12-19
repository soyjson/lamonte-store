---
date: 2026-12-19
time: "14:29 WIB"
timezone: Asia/Jakarta
task: "Fase 2 PLANLAMONAORDERS — Backend RAG Engine & Endpoint Chatbot Lamona"
prompt: "Eksekusi Fase 2 dari docs/plans/PLANLAMONAORDERS.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Membangun mesin **Retrieval-Augmented Generation (RAG)** dan endpoint publik untuk chatbot **Lamona** di backend `lamonte-backend-pretest`:
- **Knowledge Base Lamonte (`src/lib/lamona-kb.ts`):** menyimpan informasi resmi Lamonte (profil konveksi & grosir pakaian anak, aturan harga grosir bertingkat, Paket Usaha reseller, alur belanja/checkout/pembayaran/pembatalan 24 jam, dan panduan promo voucher).
- **RAG Engine (`src/lib/lamona-rag.ts`):**
  - **Live Retrieval:** menarik data live PostgreSQL (produk aktif, `productPriceTiers`, total terjual dari pesanan `paid`, serta voucher aktif berkuota & belum kedaluwarsa) lalu menggabungkannya dengan knowledge base Lamonte.
  - **Lexical Scoring + Intent Boost:** tokenisasi Bahasa Indonesia (stopword-aware) dengan pembobotan IDF + boost intent (`produk/terlaris`, `paket usaha`, `promo/voucher`, `grosir`, `alur pesanan`, `tentang lamonte`) dan menyusun `sources` (termasuk link produk `/products/[slug]`).
  - **Generator Google Gemini API + Fallback Lokal:** memanggil Google Gemini REST API (`GEMINI_API_KEY` via header `x-goog-api-key`, default `gemini-2.5-flash` lewat `GEMINI_MODEL`) dengan `systemInstruction` ketat anti-halusinasi & format harga `Rp{price}`; otomatis fallback ke perangkum grounded lokal jika `GEMINI_API_KEY` belum diisi atau terjadi gangguan jaringan/API.
- **Endpoint Publik (`src/routes/assistant.ts` & `src/app.ts`):**
  - Menambahkan `POST /api/assistant/chat` (publik tanpa login, validasi Zod `message` 1–500 karakter & `history` maks 8 giliran, rate limit in-memory 25 req/menit per IP).
  - Mendokumentasikan `GEMINI_API_KEY` dan `GEMINI_MODEL` di `.env.example`.
- **Unit Test (`tests/lamona-rag.test.ts`):** 6 unit test covering `formatIdrCompact`, retrieval Paket Usaha, retrieval voucher aktif, mode fallback grounded, panggilan Gemini API (header `x-goog-api-key`), dan validasi `400` payload kosong.

## File yang Berubah
- `[CREATED]` `../lamonte-backend-pretest/src/lib/lamona-kb.ts` — Knowledge base resmi toko & aturan belanja Lamonte.
- `[CREATED]` `../lamonte-backend-pretest/src/lib/lamona-rag.ts` — Live PostgreSQL retriever, lexical/intent scorer, generator Google Gemini API, dan fallback lokal grounded.
- `[CREATED]` `../lamonte-backend-pretest/src/routes/assistant.ts` — Route publik `POST /api/assistant/chat` dengan validasi Zod & rate limiting.
- `[MODIFIED]` `../lamonte-backend-pretest/src/app.ts` & `../lamonte-backend-pretest/.env.example` — Mendaftarkan `/api/assistant` dan menambahkan dokumentasi `GEMINI_API_KEY` / `GEMINI_MODEL`.
- `[CREATED]` `../lamonte-backend-pretest/tests/lamona-rag.test.ts` — 6 unit test RAG & validasi endpoint.

## Hasil Verifikasi
- Backend `bun test tests/lamona-rag.test.ts`: **PASS** (6/6 lulus)
- Backend `bun test`: **PASS** (31 pass, 0 fail, 48 integration skipped)
- Backend `bun run typecheck`: **PASS** (0 error)

## Status
`COMPLETED ✅` *(Approved 2026-12-19 14:32 WIB)*
