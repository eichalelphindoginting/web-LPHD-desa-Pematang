# Teknologi Website LPHD Desa Pematang

Ringkasan ini mencatat bahasa, framework, pustaka, layanan, dan alat yang digunakan oleh proyek website.

## Bahasa dan format

- **TypeScript** — bahasa utama untuk kode aplikasi, termasuk komponen dan API server.
- **TSX / JSX** — sintaks untuk menyusun antarmuka React di dalam file TypeScript.
- **HTML** — struktur halaman dirender melalui React dan Next.js.
- **CSS** — tampilan, tata letak, responsivitas, warna, dan animasi gaya. Proyek memakai stylesheet global `app/globals.css` serta impor Tailwind CSS.
- **SQL** — migrasi Supabase untuk membuat tabel, kebijakan akses, dan penyimpanan konten.

## Framework dan pustaka utama

- **Next.js 16 (App Router)** — framework aplikasi web berbasis React. Menangani halaman, routing, API server, dan optimasi build.
- **React 19** — pustaka untuk membangun antarmuka berbasis komponen.
- **Tailwind CSS 4** — sistem CSS utility yang tersedia untuk styling.
- **GSAP 3** — pustaka animasi antarmuka dan interaksi.
- **TypeScript 5** — pemeriksaan tipe saat pengembangan dan build.

## Backend dan layanan

- **Supabase** — backend untuk autentikasi admin, basis data berita/foto, serta penyimpanan gambar menggunakan Supabase Storage.
- **`@supabase/supabase-js` dan `@supabase/ssr`** — pustaka untuk mengakses Supabase dari aplikasi dan mengelola sesi autentikasi server.
- **WeatherAPI.com** — sumber data cuaca yang diakses oleh endpoint server Next.js. Kuncinya disimpan sebagai `WEATHERAPI_KEY` di environment, bukan di kode browser.

## Alat pengembangan dan deployment

- **Node.js dan npm** — menjalankan aplikasi dan mengelola dependensi.
- **ESLint 9 dengan konfigurasi Next.js** — pemeriksaan kualitas dan aturan kode.
- **Vercel** — platform deployment yang dituju; framework Next.js didukung langsung.

## Struktur penting

- `app/` — halaman, layout, stylesheet global, serta endpoint API.
- `app/api/` — endpoint server, termasuk endpoint cuaca dan pengelolaan konten.
- `supabase/migrations/` — skrip SQL untuk menyiapkan basis data dan kebijakan Supabase.
- `public/` — gambar dan aset statis yang ditampilkan di website.
- `.env.local` — konfigurasi lokal untuk URL/kunci publik Supabase dan kunci WeatherAPI. File ini tidak untuk dimasukkan ke Git; nilai yang diperlukan harus disetel sebagai environment variables saat deployment.

## Perintah proyek

```bash
npm run dev    # menjalankan server pengembangan
npm run build  # membuat build produksi
npm run start  # menjalankan build produksi
npm run lint   # menjalankan ESLint
```
