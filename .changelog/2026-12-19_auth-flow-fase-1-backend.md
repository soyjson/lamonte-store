---
date: 2026-12-19
time: "16:34 WIB"
timezone: Asia/Jakarta
task: "Fase 1 PLANAUTHFLOW — Backend Auth Register, Forgot Password & Reset Password"
prompt: "Eksekusi Fase 1 dari docs/plans/PLANAUTHFLOW.md (Mode BERTAHAP)"
author: Antigravity
---

## Ringkasan Perubahan
Membangun endpoint backend pendaftaran akun dan alur lupa/atur ulang kata sandi di `lamonte-backend-pretest`:
- **Token & Pengiriman Email Reset Sandi (`src/lib/password-reset.ts`):**
  - Menambahkan `signPasswordResetToken` & `verifyPasswordResetToken` (HMAC-SHA256 dengan domain prefix `"password-reset:"` terpisah dari Bearer session token, TTL 30 menit, serta fingerprint `passwordHash` agar token otomatis hangus/single-use setelah kata sandi diganti).
  - Menambahkan `sendPasswordResetEmail` melalui **Resend REST API** (`RESEND_API_KEY`, `MAIL_FROM`, `FRONTEND_URL`) dengan template email Bahasa Indonesia Lamonte dan fallback aman ke console server di lingkungan dev bila `RESEND_API_KEY` belum diisi.
- **Endpoint Auth Baru (`src/routes/auth.ts`):**
  - `POST /api/auth/register`: validasi Zod (`name` 2–100, `email`, `password` 8–128), rate limit per IP, hash sandi `Bun.password.hash`, proteksi duplikat email `409`, dan langsung menerbitkan token sesi (`201`) untuk auto-login.
  - `POST /api/auth/forgot-password`: validasi Zod (`email`), rate limit IP+email (`429`), kirim tautan `${FRONTEND_URL}/reset-password?token=...`, dan selalu mengembalikan `200 OK` netral (anti-enumerasi email).
  - `POST /api/auth/reset-password`: verifikasi token & fingerprint `passwordHash`, update `users.passwordHash`, dan bersihkan throttle gagal login.
- **Konfigurasi & Pengujian (`.env.example`, `tests/password-reset.test.ts`):**
  - Menambahkan `RESEND_API_KEY`, `MAIL_FROM`, dan `FRONTEND_URL` ke `.env.example`.
  - Menambahkan 4 unit test untuk token reset, domain separation, single-use fingerprint, Resend API mock & fallback console, serta validasi `400` pada ketiga endpoint.

## File yang Berubah
- `[CREATED]` `../lamonte-backend-pretest/src/lib/password-reset.ts` — Token HMAC-SHA256 single-use & mailer Resend API + fallback dev console.
- `[MODIFIED]` `../lamonte-backend-pretest/src/routes/auth.ts` — Menambahkan `POST /api/auth/register`, `POST /api/auth/forgot-password`, & `POST /api/auth/reset-password`.
- `[MODIFIED]` `../lamonte-backend-pretest/.env.example` — Menambahkan `RESEND_API_KEY`, `MAIL_FROM`, & `FRONTEND_URL`.
- `[CREATED]` `../lamonte-backend-pretest/tests/password-reset.test.ts` — 4 unit test reset token, Resend/console mailer, & validasi payload auth.

## Hasil Verifikasi
- Backend `bun test tests/password-reset.test.ts`: **PASS** (4/4 lulus)
- Backend `bun test`: **PASS** (35 pass, 0 fail, 48 integration skipped)
- Backend `bun run typecheck`: **PASS** (0 error)

## Status
`COMPLETED ✅` *(Approved 2026-12-19 16:36 WIB)*
