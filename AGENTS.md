# Lamonte Frontend Pretest — Aturan Proyek

Aplikasi web e-commerce Lamonte berbasis Astro 7 SSR (`@astrojs/vercel`), React 19 islands, Tailwind CSS v4, dan arsitektur BFF ke backend Hono. Aturan Global berlaku penuh (jangan diduplikasi di sini).

## 1. Sumber Acuan & Prioritas Kebenaran
- **Implementasi Aktual Menang:** Kode sumber di `src/`, kontrak API di `src/types/api.ts`, dan lockfile `bun.lock` adalah single source of truth.
- **Blueprint & Tracking:** `docs/PROJECT-STRUCTURE.md`, `docs/DESIGN-SYSTEM.md`, `docs/plans/`, serta `.changelog/` + `laporan.md`.
- **Aturan Domain Spesifik (`.agents/rules/`):**
  - Arsitektur & Standar Teknis: `.agents/rules/project-architecture.md`
  - Siklus Dokumentasi: `.agents/rules/documentation-lifecycle.md`
- **Project Skills (`.agents/skills/`):** `antislop`, `astro`, `vercel-react-best-practices`, `tanstack-query`, `vitest`, `react-hook-form`, `zod-4` (terkunci di `skills-lock.json`). Untuk pekerjaan UI/copy, baca `docs/DESIGN-SYSTEM.md` lalu terapkan `antislop` sebagai filter.

## 2. Alur Pengerjaan & Gerbang Persetujuan
- Kerjakan **hanya tugas/fase yang diminta eksplisit**. Plan mengikuti mode eksekusi pilihan pengguna; default 1 fase per iterasi.
- Setelah implementasi & verifikasi selesai, laporkan status: `IMPLEMENTED — AWAITING APPROVAL`.
- Setelah disetujui pengguna: perbarui `.changelog/` + `laporan.md` serta sinkronkan `docs/PROJECT-STRUCTURE.md`. Dilarang commit/push otomatis tanpa instruksi.

## 3. Tech Stack Terkunci & Perintah Utama
- **Runtime / Package Manager:** Bun (`bun.lock`) & Node `>=22.23.4` (dilarang mencampur package manager lain).
- **Dev Server (background):** `bun astro dev --background` (`stop` / `status` / `logs`).
- **Perintah:** `bun run dev` | `bun run check` | `bun run test` | `bun run build`
