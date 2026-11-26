# Keuanganku

Aplikasi pencatat keuangan pribadi berbasis Next.js (App Router), Supabase, dan Gemini AI.

## Fitur Utama

- **Dashboard bulanan**: ringkasan saldo, pemasukan, pengeluaran, grafik donat per kategori, dan navigasi antarbulan (`Asia/Jakarta`).
- **Transaksi**: tambah, ubah, hapus (dengan konfirmasi), cari catatan/toko, filter jenis & kategori, serta ekspor CSV bulanan.
- **Anggaran & Kategori**: atur batas anggaran bulanan per kategori pengeluaran, ubah warna kategori, ganti nama, atau hapus kategori.
- **Scan Nota AI (`/scan`)**: unggah/foto struk belanja lalu ekstrak merchant, tanggal, total, kategori, dan rincian item menggunakan Gemini Vision API.
- **Tanya AI (`/chat`)**: asisten keuangan multi-turn berbasis Gemini function calling untuk menganalisis transaksi dan status anggaran dari data Supabase milik pengguna.

## Persiapan Database (Supabase)

Jalankan file migrasi SQL berikut secara berurutan di Supabase SQL Editor atau CLI:

1. `supabase/migrations/001_init.sql`
2. `supabase/migrations/002_category_color_budget.sql`

## Variabel Lingkungan (`.env.local`)

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
GEMINI_API_KEY=...
# Opsional:
# GEMINI_MODEL=gemini-3.8-flash
# GEMINI_FALLBACK_MODEL=...
```

## Menjalankan Proyek

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

## Verifikasi

```bash
npx tsc --noEmit
npm run lint
npm run build
```
