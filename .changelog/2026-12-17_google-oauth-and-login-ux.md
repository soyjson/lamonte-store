---
date: 2026-12-17
time: "22:16 WIB"
timezone: Asia/Jakarta
task: "Google OAuth 2.0 (Backend + Astro BFF PKCE) & Checkbox Lihat Kata Sandi"
prompt: "Ubah lihat password menjadi checkbox di bawah input kata sandi dan buat tombol 'Lanjutkan dengan Google' bekerja"
author: Antigravity
---

## Ringkasan Perubahan
Mengubah kontrol visibilitas kata sandi menjadi checkbox di bawah input dan membangun alur Google OAuth 2.0 penuh (Authorization Code + PKCE S256 + state anti-CSRF) lintas backend Hono & Astro BFF:
- **Backend (`lamonte-backend-pretest`):**
  - Menambahkan `src/lib/google-auth.ts` (`verifyGoogleIdToken` memverifikasi `id_token` lewat endpoint resmi Google `tokeninfo`, cek `email_verified`, `iss`, `exp`, dan `aud === GOOGLE_CLIENT_ID`).
  - Menambahkan `POST /api/auth/google` di `src/routes/auth.ts`: memverifikasi Google ID token, login akun eksisting (mempertahankan role) atau auto-provision akun `customer` baru dengan `passwordHash: null`, lalu menerbitkan token sesi Lamonte standar.
- **Frontend Astro BFF (`lamonte-frontend-pretest`):**
  - Menambahkan `src/lib/google-oauth.ts` (PKCE S256, `state` random + `timingSafeEqual`, cookie `httpOnly` `lamonte_google_oauth` sekali pakai) & `src/lib/google-oauth-errors.ts` (browser-safe error mapper).
  - Menambahkan BFF route `GET /api/auth/google` (`src/pages/api/auth/google/index.ts`) dan `GET /api/auth/google/callback` (`src/pages/api/auth/google/callback.ts`) yang menukar kode otorisasi server-to-server ke Google, memanggil backend `POST /api/auth/google`, menyimpan cookie sesi `lamonte_session`, dan redirect ke halaman tujuan aman (`safeRedirect`).
  - Memperbarui `src/components/LoginForm.tsx` & `src/pages/login.astro`: mengganti tombol dalam input menjadi checkbox **Lihat kata sandi** di bawah input, menyambungkan tombol **Lanjutkan dengan Google** ke `/api/auth/google?redirect=...`, serta menampilkan toast untuk `?oauth_error=...`.
  - Memperbarui `.env.example` di kedua repo dengan variabel `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`.
  - Menambahkan 2 unit test di `src/lib/google-oauth.test.ts` & memperbarui 2 unit test di `src/components/LoginForm.test.tsx`.

## File yang Berubah
- `[CREATED]` `../lamonte-backend-pretest/src/lib/google-auth.ts` — Verifikasi Google ID Token.
- `[MODIFIED]` `../lamonte-backend-pretest/src/routes/auth.ts` & `../lamonte-backend-pretest/.env.example` — Endpoint `POST /api/auth/google` & dokumentasi `GOOGLE_CLIENT_ID`.
- `[CREATED]` `src/lib/google-oauth.ts`, `src/lib/google-oauth-errors.ts`, & `src/lib/google-oauth.test.ts` — Helper OAuth PKCE/state/cookie + 2 unit test.
- `[CREATED]` `src/pages/api/auth/google/index.ts` & `src/pages/api/auth/google/callback.ts` — Endpoint BFF start & callback Google OAuth.
- `[MODIFIED]` `src/components/LoginForm.tsx`, `src/components/LoginForm.test.tsx`, `src/pages/login.astro`, `src/lib/endpoints.ts`, `.env.example` — Checkbox lihat kata sandi, tautan Google OAuth aktif, penanganan `oauth_error` via toast, + 2 unit test.

## Hasil Verifikasi
- Backend `bun run typecheck` (`lamonte-backend-pretest`): **PASS** (0 error)
- Frontend `bun run test -- --run` (Vitest): **PASS** (14 file test, 43/43 test lulus)
- Frontend `bunx tsc --noEmit`: **PASS** (0 error)
- Frontend `bun run build` (`astro build` SSR Node standalone): **PASS** (selesai 2.73s)

## Status
`COMPLETED ✅ (Approved by Kenzo — 2026-12-17 23:17 WIB)`
