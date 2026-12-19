---
date: 2026-12-19
time: "15:21 WIB"
timezone: Asia/Jakarta
task: "Animasi Auto-Hide Label 'Tanya Lamona' pada Launcher Live Chat Mobile"
prompt: "Tambahkan tampilan teks 'Tanya Lamona' pada launcher mobile saat halaman dimuat lalu menghilang dengan animasi dalam 5 detik atau saat halaman di-scroll"
author: Antigravity
---

## Ringkasan Perubahan
- Memperbarui tombol launcher floating pada `src/components/LamonaChatWidget.tsx` agar di tampilan mobile (`< md`) teks **"Tanya Lamona"** tampil saat halaman selesai dimuat, lalu menyusut halus menggunakan padding konstan (`px-3.5`, tanpa snap `w-auto` → `w-12`) dan CSS Grid `grid-cols-[1fr]` → `grid-cols-[0fr]` (`transition-[grid-template-columns,margin,opacity] duration-300 ease-out`) sehingga ikon chat hanya bergeser satu arah ke kanan menuju pusat lingkaran `48×48px` tanpa efek memantul, setelah **5 detik** atau segera saat pengguna **meng-scroll** halaman (`15:26 WIB`). Pada tablet/desktop (`md+`), label tetap tampil normal.
- Mengganti ikon lingkaran avatar profil **Lamona** di header live chat dengan gambar resmi `public/favicon.svg` (`36×36`, `rounded-full`, `bg-white`, `draggable={false}`) (`15:32 WIB`).
- Menambahkan 2 unit test di `src/components/LamonaChatWidget.test.tsx` untuk memverifikasi timer 5 detik (`vi.useFakeTimers`), trigger scroll, serta atribut `src="/favicon.svg"` pada profil Lamona.

## File yang Berubah
- `[MODIFIED]` `src/components/LamonaChatWidget.tsx` — Menambahkan state `showMobileLabel`, timer 5 detik + scroll listener (`passive`, `once`), padding konstan `px-3.5` + `grid-cols-[1fr]` → `grid-cols-[0fr]` agar ikon chat hanya bergeser halus ke kanan tanpa memantul, serta memakai `/favicon.svg` sebagai foto profil **Lamona** (`15:32 WIB`).
- `[MODIFIED]` `src/components/LamonaChatWidget.test.tsx` — Menambahkan verifikasi auto-hide 5 detik, auto-hide saat scroll, & foto profil `/favicon.svg`.

## Hasil Verifikasi
- `bun run test -- --run` (Vitest): **PASS** (17 file test, 51/51 test lulus)
- `bunx tsc --noEmit`: **PASS** (0 error)
- `bun run build` (`astro build` `@astrojs/vercel`): **PASS** (24.75s, `Complete!`)
- `bun run check` (`astro check`): **NOT RUN** *(kendala bawaan `@astrojs/check` vs TypeScript 7.0)*

## Status
`COMPLETED ✅` *(Approved 2026-12-19 15:43 WIB)*
