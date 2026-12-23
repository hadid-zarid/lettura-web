# Panduan memasang Lettura

Semua langkah dilakukan lewat browser. Kunci dan kata sandi hanya diisi di Supabase dan Vercel, jangan ditulis di kode atau dikirim ke chat.

## 1. Supabase

1. Buka https://supabase.com/dashboard, lalu buat proyek baru. Pilih wilayah Singapore. Simpan kata sandi database di pengelola kata sandi Anda.
2. Buka **SQL Editor**, tempel seluruh isi `supabase/migrations/20261223150000_awal.sql`, lalu klik **Run**. Jalankan sekali saja.
3. Buka **Authentication > Users > Add user**. Isi email dan kata sandi Anda, lalu centang konfirmasi otomatis.
4. Di pengaturan **Authentication**, matikan pendaftaran pengguna baru.
5. Di **Project Settings**, catat alamat proyek (`https://….supabase.co`), publishable key, dan secret key.

## 2. Vercel

1. Buka https://vercel.com/new, sambungkan GitHub, lalu impor repositori `lettura-web`. Vercel mengenali Next.js sendiri.
2. Sebelum klik Deploy, isi **Environment Variables**:

| Nama | Isi |
| --- | --- |
| `SUPABASE_URL` | alamat proyek Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | publishable key |
| `SUPABASE_SECRET_KEY` | secret key |
| `EMAIL_PEMILIK` | email yang dibuat di langkah 1.3 |
| `KUNCI_TUGAS` | kata acak buatan sendiri, minimal 20 karakter (32 atau lebih lebih baik) |
| `SITUS_TERKUNCI` | opsional. Isi `1` supaya semua halaman wajib login |

3. Klik **Deploy**, lalu catat alamat situsnya.

Tanpa `SITUS_TERKUNCI`, siapa pun yang tahu alamatnya bisa membaca halaman berita dan Lab, termasuk skuad FPL dari ID tim Anda. Pengaturan selalu wajib login.

## 3. Isi data pertama

1. Buka `/masuk` di situs Anda, lalu masuk.
2. Di Pengaturan, isi ID tim FPL, lalu klik keempat tombol di **Ambil data sekarang**.
3. Buka halaman **Tentang**. Di sana terlihat sumber mana yang terbaca dari server Vercel dan alasan yang gagal.

## 4. Jadwal otomatis

Vercel gratis hanya boleh menjalankan jadwal sekali sehari, jadi pemicunya Supabase Cron.

1. Di Supabase, buka **Integrations > Vault**, lalu tambahkan dua rahasia:
   - `alamat_situs`: alamat situs Vercel, misalnya `https://lettura-web.vercel.app`
   - `kunci_tugas`: sama persis dengan `KUNCI_TUGAS` di Vercel
2. Buka **SQL Editor**, tempel isi `supabase/jadwal.sql`, lalu klik **Run**.
3. Setelah 30 menit, cek **Tugas terakhir** di halaman Tentang.

Pakai alamat utama situs, bukan alamat pratinjau. Alamat pratinjau biasanya dikunci Vercel, sehingga jadwalnya ditolak.

## Kalau ada masalah

| Gejala | Yang dicek |
| --- | --- |
| "Data gagal dimuat" | Variabel di Vercel dan SQL di langkah 1.2. Setelah mengubah variabel, lakukan Redeploy. |
| Tidak bisa masuk | `EMAIL_PEMILIK` harus sama dengan email di Supabase Authentication. |
| Tugas tidak berjalan | `kunci_tugas` harus sama dengan `KUNCI_TUGAS`, dan `alamat_situs` harus benar. Balasannya ada di tabel `net._http_response`. |
| Satu sumber gagal | Biasanya sementara. Kalau gagal berhari-hari, hapus barisnya di `lib/sumber.ts`. |

## Menjalankan di laptop (opsional)

Salin `.env.example` menjadi `.env.local` dan isi, lalu jalankan `npm install` dan `npm run dev`. `npm run uji` menguji logikanya, dan `npm run uji-sumber` mengecek semua sumber berita.
