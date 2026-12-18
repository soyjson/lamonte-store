---
date: 2026-12-18
time: "00:34 WIB"
timezone: Asia/Jakarta
task: "Konfigurasi Deployment Vercel (@astrojs/vercel, vercel.json, & PUBLIC_WS_URL)"
prompt: "Project web ini akan dideploy ke Vercel. Siapkan konfigurasinya"
author: Antigravity
---

## Ringkasan Perubahan
Menyiapkan konfigurasi deployment produksi ke **Vercel** untuk aplikasi Astro 7 SSR + React 19 + Bun:
- Mengganti adapter `@astrojs/node` dengan adapter resmi `@astrojs/vercel@12.0.2` (peer dependency `astro: ^7.0.0`) di `package.json`, `bun.lock`, dan `astro.config.mjs` dengan `maxDuration: 30` agar timeout upstream BFF 15 detik tidak terpotong batas default serverless.
- Menyesuaikan `package.json` `"engines": { "node": "24.x" }` ke format major `.x` yang diterima Vercel sekaligus memenuhi batas minimum Astro 7 (`>=22.23.4`).
- Menambahkan `vercel.json` (`framework: "astro"`, `installCommand: "bun install --frozen-lockfile"`, `buildCommand: "bun run build"`, dan security headers `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).
- Menambahkan `.vercel/` ke `.gitignore` agar output build lokal tidak masuk ke Git.
- Menambahkan dukungan opsional `PUBLIC_WS_URL` di `src/lib/chat-ws.ts` (+ unit test di `src/lib/chat-ws.test.ts` & dokumentasi di `.env.example`) untuk koneksi WebSocket live chat di produksi Vercel (karena Vercel Serverless tidak memproksi WebSocket), sambil mempertahankan fallback same-origin di dev lokal.
- Memperbarui dokumentasi deployment di `README.md`, `AGENTS.md`, dan `.agents/rules/project-architecture.md`.

## File yang Berubah
- `[MODIFIED]` `package.json` & `bun.lock` — Menginstal `@astrojs/vercel@^12.0.2`, menghapus `@astrojs/node`, dan mengubah `engines.node` menjadi `"24.x"`.
- `[MODIFIED]` `astro.config.mjs` — Menggunakan adapter `@astrojs/vercel` dengan `{ maxDuration: 30 }`.
- `[CREATED]` `vercel.json` — Konfigurasi deployment Vercel (Bun frozen lockfile, Astro framework, & security headers).
- `[MODIFIED]` `.gitignore` — Mengabaikan folder build `.vercel/`.
- `[MODIFIED]` `src/lib/chat-ws.ts` & `src/lib/chat-ws.test.ts` — Dukungan override `PUBLIC_WS_URL` (auto-normalisasi `https://` → `wss://`) + verifikasi unit test.
- `[MODIFIED]` `.env.example` — Menambahkan dokumentasi opsional `PUBLIC_WS_URL`.
- `[MODIFIED]` `README.md`, `AGENTS.md`, `.agents/rules/project-architecture.md` — Menyelaraskan dokumentasi adapter `@astrojs/vercel` dan panduan deploy Vercel.

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (14 file test, 43/43 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` dengan `@astrojs/vercel`): **PASS** (selesai 25.62s; `.vercel/output/config.json` v3 & `_render.func/.vc-config.json` dengan `maxDuration: 30` terverifikasi)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅ (Approved by Kenzo — 2026-12-18 00:53 WIB)`
