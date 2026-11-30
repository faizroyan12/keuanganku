# Panduan Pengembangan Keuanganku

Dokumen ini berisi rangkuman arsitektur, konvensi, dan aturan coding untuk proyek Keuanganku.

## Tech Stack Utama

- **Framework**: Next.js 16 (App Router) & React 19.
- **Styling**: Tailwind CSS 4 dengan variabel tema kustom.
- **Backend & Auth**: Supabase (@supabase/ssr).
- **AI**: Gemini AI (SDK Google AI & REST API) untuk scan nota dan chat asisten.
- **Runtime**: Node.js dengan TypeScript.

## Konvensi Penamaan

- **File & Folder**: Gunakan `kebab-case` untuk semua file (`.ts`, `.tsx`) dan direktori di dalam `app/` dan `lib/`.
- **Komponen**: Nama fungsi komponen menggunakan `PascalCase`, namun nama filenya tetap `kebab-case.tsx`.
- **Server Actions**: Didefinisikan dalam `actions.ts` di level folder yang relevan (misal: `app/actions.ts` atau `app/login/actions.ts`).

## Pola Supabase Client

Proyek ini menggunakan pola SSR (Server-Side Rendering) yang ketat:

1. **Server Component & Actions**: 
   - Gunakan `createClient()` dari `@/lib/supabase/server`.
   - Pastikan memanggil `await supabase.auth.getClaims()` untuk verifikasi sesi sebelum operasi data sensitif.
2. **Middleware**: 
   - Refresh sesi ditangani di `lib/supabase/proxy.ts` yang dipanggil melalui `proxy.ts` (middleware Next.js).
3. **Client Component**: 
   - Hindari pembuatan client Supabase di sisi client jika memungkinkan. Gunakan Server Actions untuk mutasi data.

## Aturan Coding & UI

### 1. Penanganan Tanggal & Waktu
- **Zona Waktu**: Selalu gunakan `Asia/Jakarta` (WIB) untuk semua pencatatan transaksi.
- **Helper**: Gunakan `jakartaDateParts()` dari `@/lib/format` untuk mendapatkan tanggal hari ini dalam format yang benar, terlepas dari zona waktu server.

### 2. Format Mata uang
- Gunakan helper `idr(number)` untuk tampilan nominal lengkap (misal: Rp25.000).
- Gunakan `idrCompact(number)` untuk tampilan ringkas di grafik/donut (misal: Rp25rb, Rp1,2jt).

### 3. Konsistensi UI
Gunakan konstanta styling dari `@/lib/format` untuk menjaga desain fintech minimalis (Wise/Linear):
- `CARD_CLASS`: Kontainer putih bersih, border tipis 1px, `rounded-xl`, tanpa shadow tebal.
- `FIELD_CLASS`: Input `rounded-xl` dengan border netral dan fokus tajam.
- `BTN_PRIMARY`: Tombol slate gelap (`bg-slate-900`), `rounded-xl`, tegas.
- `NUMS`: Gunakan `tabular-nums` untuk semua tampilan angka nominal agar presisi secara tipografi.

### 4. Integrasi AI
- Fungsi utilitas AI berada di `lib/gemini.ts`.
- Gunakan `callGemini` yang mendukung retry otomatis dan model fallback.
- Jangan hardcode API Key; gunakan variabel lingkungan `GEMINI_API_KEY`.

### 5. Mutasi Data
- Gunakan `useActionState` di Client Component untuk menangani form submission melalui Server Actions.
- Selalu panggil `revalidatePath('/')` setelah mutasi sukses untuk memperbarui cache dashboard.

## Struktur Database (Penting)
- **Transactions**: Terikat ke `user_id` (via RLS) dan `category_id`.
- **Categories**: Unik per `(user_id, name, type)`. Jika kategori belum ada saat simpan transaksi, gunakan fungsi `resolveCategory` di `actions.ts` untuk membuatnya secara otomatis.
- **Budgets**: Disimpan di kolom `budget` pada tabel `categories`.
