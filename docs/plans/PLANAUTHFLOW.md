# PLANAUTHFLOW — Pengembangan Halaman Masuk (`/login`), Daftar (`/register`), & Atur Ulang Kata Sandi (`/reset-password`)

> **Status:** COMPLETED
> **Goal:** Menyederhanakan tampilan kartu autentikasi (tanpa logo & deskripsi di dalam card, judul **"Masuk ke Lamonte"** / **"Daftar Akun Lamonte"**), menambahkan tautan **"Lupa kata sandi"** di bawah tombol Masuk serta tautan **"Belum memiliki akun? Daftar"** / **"Sudah terdaftar? Masuk"** di bawah tombol Google, membangun halaman `/register` (auto-login setelah daftar), dan membangun alur lengkap lupa/atur ulang kata sandi di `/reset-password` (kirim tautan ke email via Resend API dengan fallback dev log + form atur kata sandi baru lewat `?token=...`).
> **Mode:** BERTAHAP (dipilih Kenzo, 2026-12-19)
> **Aturan eksekusi (BERTAHAP):** 1 fase per iterasi → `IMPLEMENTED — AWAITING APPROVAL` → approve Kenzo (ceklis kotak) → tanya Kenzo apakah lanjut → lanjut ke fase berikutnya hanya bila diinstruksikan. Tanpa auto-commit.

---

## 0. Ringkasan Temuan & Baseline

- **Backend (`lamonte-backend-pretest/src/routes/auth.ts`):**
  - Saat ini baru menyediakan `POST /api/auth/login`, `GET /api/auth/me`, dan `POST /api/auth/google`.
  - Belum memiliki endpoint pendaftaran (`POST /api/auth/register`), permintaan tautan reset kata sandi (`POST /api/auth/forgot-password`), dan konfirmasi reset kata sandi (`POST /api/auth/reset-password`).
  - Tabel `users` (`src/db/schema.ts`) sudah memiliki kolom `email` (`unique`), `name`, `role` (`default: "customer"`), `passwordHash`, `createdAt`, sehingga token reset kata sandi dapat dibuat secara stateless & single-use berbasis HMAC-SHA256 yang mengikat fingerprint `passwordHash` saat ini (otomatis hangus setelah kata sandi diganti, tanpa perlu migrasi skema DB).
- **Frontend (`lamonte-frontend-pretest`):**
  - `src/pages/login.astro` saat ini masih menampilkan gambar logo `/lamonte-logo.jpeg`, judul **"Masuk ke Akun Lamonte"**, dan paragraf deskripsi di dalam kartu.
  - `src/components/LoginForm.tsx` belum memiliki link **"Lupa kata sandi"** di bawah tombol **Masuk** dan belum memiliki link **"Belum memiliki akun? Daftar"** di bawah tombol **Lanjutkan dengan Google**.
  - Belum ada halaman `/register`, `/reset-password`, maupun BFF `POST /api/auth/register`.

---

## 1. Keputusan Kunci yang Disetujui Kenzo

| # | Topik | Keputusan | Status |
|---|---|---|---|
| 1 | **Pengiriman Email & Alur `/reset-password`** | Backend memakai **Resend API** (`RESEND_API_KEY`, `MAIL_FROM`, `FRONTEND_URL`) dengan fallback dev log tautan di console server bila key belum diisi; `/reset-password` mendukung 2 tahap: (1) kirim tautan atur ulang ke email & (2) ubah kata sandi baru lewat `?token=...`. | Disetujui Kenzo |
| 2 | **Alur Pasca-Pendaftaran `/register`** | **Auto-login**: backend mengembalikan `{ token, expiresAt, user }` dan BFF `POST /api/auth/register` langsung menyimpan cookie sesi `httpOnly` lalu mengalihkan pengguna ke halaman tujuan / Beranda. | Disetujui Kenzo |
| 3 | **Mode Eksekusi** | **BERTAHAP** (2 fase — approve per fase). | Disetujui Kenzo |

---

## 2. Peta Fase & Dependensi (Mermaid)

```mermaid
flowchart TD
    F1["Fase 1: Backend Auth (POST /register, /forgot-password, /reset-password, HMAC Token & Resend Mailer + Unit Tests)"] --> F2["Fase 2: Frontend BFF /api/auth/register + Pembaruan UI /login + Halaman /register & /reset-password + Tests & Docs"]
```

---

## 3. Rincian Fase & Checklist Eksekusi

### [x] Fase 1 — Backend Auth: Register, Forgot Password & Reset Password (`lamonte-backend-pretest`)
> Delegasi: tidak

- [x] Buat modul `src/lib/password-reset.ts`:
  - [x] Helper `signPasswordResetToken` & `verifyPasswordResetToken` (HMAC-SHA256, TTL 30 menit, `purpose: "password_reset"`, menyertakan fingerprint `passwordHash` saat ini agar otomatis invalid/single-use setelah kata sandi berubah).
  - [x] Helper `sendPasswordResetEmail({ to, name, resetUrl })`: kirim email Bahasa Indonesia melalui **Resend REST API** (`https://api.resend.com/emails`, header `Authorization: Bearer ${RESEND_API_KEY}`) bila `RESEND_API_KEY` tersedia; fallback aman mencetak tautan reset ke console server pada lingkungan dev bila belum diisi.
- [x] Tambahkan 3 endpoint baru di `src/routes/auth.ts`:
  - [x] `POST /api/auth/register`: validasi Zod (`name` 2–100 karakter, `email` valid max 254, `password` minimal 8–128 karakter), cek duplikat email (`409 Conflict` dengan pesan jelas), hash sandi via `Bun.password.hash`, buat user ber-role `customer`, terbitkan token sesi (`signAuthToken`), dan kembalikan `201 { data: { token, expiresAt, user } }`.
  - [x] `POST /api/auth/forgot-password`: validasi Zod (`email`), rate limit per IP+email, bila akun ditemukan buat reset token & kirim email ke `${FRONTEND_URL}/reset-password?token=...`; selalu kembalikan `200` dengan pesan netral anti-enumerasi email.
  - [x] `POST /api/auth/reset-password`: validasi Zod (`token`, `password` minimal 8–128 karakter), verifikasi token + cek kecocokan fingerprint `passwordHash` akun di DB (`400` bila invalid/kedaluwarsa/sudah dipakai), perbarui `passwordHash` via `Bun.password.hash`, bersihkan throttle gagal login, dan kembalikan `200 { data: { message } }`.
- [x] Tambahkan `RESEND_API_KEY`, `MAIL_FROM`, dan `FRONTEND_URL` pada `lamonte-backend-pretest/.env.example`.
- [x] Tambahkan unit test backend `tests/password-reset.test.ts` (verifikasi sign/verify token, invalidasi saat passwordHash berubah, pengiriman Resend API via mock `fetch`, fallback dev, serta validasi payload `register`/`forgot-password`/`reset-password`).
- [x] Verifikasi backend: `bun test` dan `bun run typecheck`.

---

### [x] Fase 2 — Frontend BFF Register, Penyederhanaan UI `/login`, Halaman `/register` & `/reset-password` (`lamonte-frontend-pretest`)
> Delegasi: tidak

- [x] Tambahkan kontrak tipe (`RegisterRequest`, `ForgotPasswordRequest`, `ResetPasswordRequest`, `AuthMessageResponse`) di `src/types/api.ts` dan path di `src/lib/endpoints.ts`.
- [x] Buat BFF endpoint `src/pages/api/auth/register.ts` (proteksi CSRF `isCrossSite`, teruskan `x-forwarded-for`, panggil `POST /api/auth/register`, set cookie sesi `httpOnly` via `setSessionCookie`, kembalikan `BffLoginResponse` tanpa ekspos token).
- [x] Perbarui halaman Masuk (`src/pages/login.astro` & `src/components/LoginForm.tsx`):
  - [x] Hapus gambar logo `/lamonte-logo.jpeg` dan paragraf deskripsi dari dalam card.
  - [x] Ubah judul card menjadi **"Masuk ke Lamonte"**.
  - [x] Tambahkan tautan **"Lupa kata sandi"** di bawah tombol **Masuk** menuju `/reset-password`.
  - [x] Tambahkan tautan **"Belum memiliki akun? Daftar"** di bawah tombol **Lanjutkan dengan Google** menuju `/register` (mempertahankan parameter `?redirect=...` bila ada).
- [x] Buat halaman Daftar (`src/pages/register.astro` & `src/components/RegisterForm.tsx`):
  - [x] Terapkan UI card identik (tanpa logo & deskripsi, judul **"Daftar Akun Lamonte"**).
  - [x] Form dengan React Hook Form + Zod v4 (`Nama lengkap`, `Email`, `Kata sandi` min. 8 karakter, `Konfirmasi kata sandi`, checkbox **Lihat kata sandi**, tombol **Daftar**, pemisah `atau`, tombol **Lanjutkan dengan Google**).
  - [x] Tautan **"Sudah terdaftar? Masuk"** di bawah tombol **Lanjutkan dengan Google** menuju `/login` (mempertahankan `?redirect=...`).
  - [x] Auto-login setelah daftar sukses + Sonner toast + redirect ke `redirectTo`.
- [x] Buat halaman Atur Ulang Kata Sandi (`src/pages/reset-password.astro` & `src/components/ResetPasswordForm.tsx`):
  - [x] Terapkan UI card konsisten (tanpa logo & deskripsi).
  - [x] **Tahap 1 (tanpa `?token=`):** judul **"Atur Ulang Kata Sandi"**, input Email, tombol **"Kirim Tautan Atur Ulang"**, state konfirmasi email terkirim + tombol kirim ulang, dan tautan kembali ke `/login`.
  - [x] **Tahap 2 (dengan `?token=...`):** judul **"Buat Kata Sandi Baru"**, input `Kata sandi baru` + `Konfirmasi kata sandi` + checkbox **Lihat kata sandi**, tombol **"Simpan Kata Sandi Baru"**, lalu redirect ke `/login` dengan Sonner toast sukses.
- [x] Perbarui/tambahkan unit test: `LoginForm.test.tsx`, `RegisterForm.test.tsx`, dan `ResetPasswordForm.test.tsx`.
- [x] Sinkronkan `docs/PROJECT-STRUCTURE.md`, `.changelog/`, dan `laporan.md`, lalu jalankan verifikasi penuh (`bun run test -- --run`, `bunx tsc --noEmit`, `bun run build`) + audit `antislop`.

---

## 4. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| **Email enumeration pada endpoint lupa kata sandi** | Penyerang dapat menebak email terdaftar di Lamonte. | `POST /api/auth/forgot-password` selalu mengembalikan `200 OK` dengan pesan netral baik email ditemukan maupun tidak, serta dibatasi rate limit. |
| **Token reset kata sandi dipakai ulang (replay)** | Tautan reset lama bisa dipakai lagi setelah sandi diganti. | Token menyertakan fingerprint `passwordHash` akun; begitu sandi berubah, token lama otomatis ditolak `400`. |
| **User Google OAuth (`passwordHash: null`) memakai lupa kata sandi** | Bisa menetapkan kata sandi baru secara aman. | Fingerprint mendukung nilai `null` (`"oauth-no-password"`) sehingga akun Google tetap bisa mengatur kata sandi login email via alur reset resmi. |
| **`RESEND_API_KEY` belum diset di lokal** | Pengiriman email gagal saat testing lokal. | Fallback dev mencetak tautan `/reset-password?token=...` ke console backend tanpa error `500`. |

---

## 5. Definition of Done (Global)

- [x] Card `/login` tanpa logo & deskripsi, judul **"Masuk ke Lamonte"**, link **"Lupa kata sandi"** di bawah tombol **Masuk**, dan link **"Belum memiliki akun? Daftar"** di bawah tombol **Lanjutkan dengan Google**.
- [x] Halaman `/register` berfungsi penuh (UI card konsisten, judul **"Daftar Akun Lamonte"**, link **"Sudah terdaftar? Masuk"** di bawah tombol Google, validasi Zod v4, auto-login via BFF).
- [x] Halaman `/reset-password` berfungsi penuh untuk kirim email atur ulang kata sandi (Resend API + fallback dev) dan atur kata sandi baru lewat `?token=...`.
- [x] Seluruh test backend & frontend, `tsc --noEmit`, `astro build`, dan audit `antislop` berstatus **PASS**.
- [x] Dokumentasi `docs/PROJECT-STRUCTURE.md`, `.changelog/`, dan `laporan.md` tersinkronisasi.
