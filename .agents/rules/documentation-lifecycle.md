# Siklus Hidup Dokumentasi — Lamonte Frontend Pretest

- **Pelacakan Tugas (`.changelog/` + `laporan.md`):**
  - Setiap tugas perubahan kode mencatat 1 entri di `.changelog/YYYY-MM-DD_<nama_tugas>.md` dan memperbarui checkpoint di `laporan.md` (maksimal 5 checkpoint aktif; sisanya diringkas ke tabel arsip).
  - Status awal setelah implementasi: `IMPLEMENTED — AWAITING APPROVAL`.
- **Sinkronisasi Saat Persetujuan:**
  - Saat pengguna menyetujui, perbarui `.changelog/` + `laporan.md` menjadi `COMPLETED ✅`, lalu sinkronkan `docs/PROJECT-STRUCTURE.md` (dan `docs/DESIGN-SYSTEM.md` bila ada perubahan token/pola UI) agar 100% akurat.
- **Rencana Kerja:** Dokumen plan ditempatkan di `docs/plans/` (`PLAN<NAMA_UPPERCASE>.md`), bukan di root proyek.
- **Zero Duplication:** Aturan baru hanya ditulis di 1 file paling spesifik di `.agents/rules/`; jaga `AGENTS.md` tetap ramping (≤ 45 baris).
