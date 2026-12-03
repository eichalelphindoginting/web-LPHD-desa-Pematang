# LPHD Desa Pematang

Situs resmi Lembaga Pengelola Hutan Desa Pematang, dibangun dengan Next.js.

## Menjalankan situs

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

## Mengubah konten

- Data flora/fauna yang ditampilkan di website dikelola melalui tab **Flora** dan **Fauna** pada halaman `/admin`, lalu disimpan di Supabase. Berita dikelola terpisah pada tab **Berita**.
- Placeholder bertanda `[ISI NANTI]` perlu dilengkapi pengelola.
- Foto struktur LPHD, flora, fauna, dan air terjun diletakkan di `public/images` dan `public/media`.

## Cuaca

Widget memakai WeatherAPI.com untuk menampilkan kondisi cuaca saat ini di sekitar Desa Pematang. Buat akun gratis, ambil API key, lalu tambahkan ke `.env.local`:

```env
WEATHERAPI_KEY=masukkan_kunci_di_sini
```

Kunci hanya digunakan oleh server. Paket gratis WeatherAPI mencantumkan penggunaan komersial dan 100.000 panggilan per bulan; situs juga mencantumkan WeatherAPI.com sebagai sumber sesuai ketentuannya. Data diambil ulang maksimal setiap 15 menit.

## Menyiapkan Supabase untuk berita, foto, flora/fauna, dan produk KUPS

1. Di Supabase Dashboard, buka **SQL Editor**, lalu jalankan isi `supabase/migrations/20261128000000_lphd_content.sql`. Skrip ini membuat tabel, kebijakan akses, dan bucket `lphd-media`.
2. Jalankan juga isi `supabase/migrations/20261203000000_species_management.sql` untuk mengaktifkan data flora/fauna yang dikelola admin.
3. Jalankan isi `supabase/migrations/20261204000000_kups_products.sql` untuk mengaktifkan pengelolaan hasil/produk KUPS dari admin.
4. Jalankan isi `supabase/migrations/20261204000001_kups_product_multiple_images.sql` agar setiap produk KUPS dapat menyimpan hingga 6 foto.
5. Di **Authentication > Sign In / Providers** (atau pengaturan Auth), matikan **Allow new users to sign up** agar hanya akun yang dibuat pengelola yang dapat masuk.
6. Buka **Authentication > Users**, pilih **Add user**, lalu buat satu akun admin dengan email dan kata sandi yang kuat.
7. `.env.local` harus berisi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` dari halaman **Project Settings > API Keys**. Jangan masukkan secret/service role key ke variabel `NEXT_PUBLIC_` atau ke browser.
8. Jalankan ulang `npm run dev`, buka `/admin`, lalu masuk dengan akun email tadi.

Berita disimpan pada tabel `public.news`; metadata foto ada di `public.photos`, sedangkan berkasnya berada di bucket Supabase Storage `lphd-media`. Di formulir berita, foto sampul dapat diunggah langsung atau dipilih dari foto sebelumnya. Foto JPG, PNG, dan WebP maksimal 8 MB. File `.env.local` diabaikan Git; saat deploy, masukkan variabel berikut melalui pengaturan environment platform hosting:

Form flora/fauna admin menyimpan nama, deskripsi, dan status IUCN, serta menerima hingga enam foto untuk slideshow pada kartu spesies. Pastikan migrasi `20261203000000_species_management.sql` sudah dijalankan di Supabase.

Produk KUPS ditampilkan dari tabel `public.kups_products`; pengelola dapat menambah, mengubah, dan menghapus nama, harga, deskripsi, serta hingga 6 foto per produk dari tab **Produk KUPS** pada admin. Foto tampil sebagai slideshow pada kartu produk.

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
WEATHERAPI_KEY=...
```

## Deploy ke Vercel

1. Impor repository Git ke Vercel. Jika repository yang diimpor adalah folder induk, atur **Root Directory** ke `web-pengelola-desa-pematang`.
2. Pilih framework **Next.js** (biasanya terdeteksi otomatis) dan tambahkan tiga environment variable di atas untuk environment **Production** dan **Preview**. Jangan unggah isi `.env.local` ke Git.
3. Pastikan migrasi Supabase sudah dijalankan dan akun admin sudah dibuat sebelum memakai fitur admin.
4. Setelah mendapat domain Vercel, buka **Supabase > Authentication > URL Configuration**. Atur **Site URL** ke domain produksi, lalu masukkan domain produksi dan pola preview Vercel yang sesuai ke **Redirect URLs**. Untuk reset kata sandi atau tautan autentikasi email, alamat tujuan harus diizinkan di sini.
5. Deploy atau redeploy setelah environment variable disimpan. Build command bawaan Next.js Vercel dapat digunakan.

Kebijakan tulis pada migrasi memberi akses kepada peran `authenticated`, sehingga langkah mematikan pendaftaran publik penting. Jangan bagikan akun admin. Setelah migrasi dan akun dibuat, situs dapat membaca serta mengelola konten dari Supabase.
