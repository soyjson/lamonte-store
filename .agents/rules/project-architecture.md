# Arsitektur & Standar Teknis — Lamonte Frontend Pretest

- **Stack Utama:** Astro 7 (`output: "server"`, `@astrojs/node` standalone), React 19 (`@astrojs/react`), Tailwind CSS v4 (`@tailwindcss/vite`), `@tanstack/react-query` v5, `nanostores`, `react-hook-form` + `zod` v4, Vitest + Testing Library + jsdom.
- **Runtime & Package Manager:** Bun (`bun.lock`) & Node `>=22.23.4`. Gunakan `bun` secara konsisten; hindari mencampur lockfile package manager lain.
- **Pemisahan Lapisan Modul:**
  - `src/pages/`: Thin SSR orchestrator (`.astro`) dan endpoint BFF (`/api/auth/*`, `/api/[...path]`); delegasikan utilitas ke `src/lib/` dan UI interaktif ke `src/components/`.
  - `src/layouts/`: Layout halaman dan shell navigasi (`Layout.astro`).
  - `src/components/`: Komponen server `.astro` dan React islands `.tsx` terstruktur per fitur; hindari business logic berat di komponen presentasional.
  - `src/lib/`: API client (`api.ts`, `auth-api.ts`), guard SSR (`guard.ts`), CSRF (`csrf.ts`), cookie sesi (`session.ts`), sanitasi redirect (`redirect.ts`), QueryClient (`query-client.ts`), serta unit test (`*.test.ts`).
  - `src/types/`: Kontrak API backend Hono (`api.ts`) dan kontrak BFF (`bff.ts`).
  - `src/middleware.ts`: Verifikasi sesi cookie lewat `/api/auth/me` untuk halaman non-`/api/` dan pengisian `Astro.locals`.
- **Invarian Keamanan & Data:**
  - **BFF Token Isolation:** Token sesi hanya tersimpan di cookie `httpOnly` (`lamonte_session`, `sameSite: "lax"`), tidak pernah diekspos ke browser (`BffLoginResponse` menghapus `token`).
  - **CSRF & Blocked Routes:** Semua method non-safe di `/api/*` wajib melewati `isCrossSite()`; rute server-to-server (`/api/webhooks`, `/api/cron`) wajib diblokir di catch-all proxy.
  - **Proxy Dev:** Vite hanya mem-proxy `/ws` ke `API_URL`; `/api` ditangani sepenuhnya oleh Astro BFF.
  - **Safe Redirect & Money Contract:** Selalu sanitasi `?redirect=` via `safeRedirect()`. Nominal IDR berupa integer dan harga otoritatif berasal dari backend (jangan kirim `unitPrice` saat checkout).
  - **Zero Secrets:** Dilarang commit `.env*` atau menyalin kredensial ke dokumentasi.
