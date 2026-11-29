# ShofieFlower

Katalog digital dan sistem pemesanan bunga wisuda (jual, sewa, custom) untuk ShofieFlower, Pekanbaru.
Proyek Kelompok 4, mata kuliah Desain Interaksi dan Antarmuka, UIN Suska Riau.

Stack: Next.js (App Router), Tailwind CSS, Prisma + MySQL, pembayaran QRIS lewat DOKU.

## Menjalankan di komputer sendiri

1. Nyalakan MySQL (XAMPP atau Laragon) dan buat database kosong bernama `shofieflower`.
2. Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL`, `JWT_SECRET`, dan kredensial DOKU sandbox.
3. Pasang dependensi dan siapkan database:

```bash
npm install
npx prisma migrate deploy   # membuat semua tabel, termasuk tabel alamat tersimpan
npx prisma db seed          # data contoh: akun, kategori, produk
npm run dev
```

Buka http://localhost:3000.

## Akun contoh (dari seed)

| Peran | Email | Kata sandi |
| --- | --- | --- |
| Admin | admin@shofieflower.com | password123 |
| Owner | owner@shofieflower.com | password123 |
| Pelanggan | mahasiswa@uin-suska.ac.id | password123 |

Ganti kata sandi ini sebelum sistem dipakai sungguhan.

## Halaman utama

- Pelanggan: katalog, detail produk dan custom, keranjang, checkout, pembayaran, riwayat pesanan, profil dan alamat tersimpan.
- Admin (`/admin`): produk dan varian, kategori, pesanan, pengiriman dan resi, sewa dan jatuh tempo.
- Owner (`/owner/dashboard`): analisis penjualan, laporan dengan unduhan CSV, sewa jatuh tempo (hanya memantau).

## Pembayaran dan simulasi

Tombol simulasi bayar di halaman pembayaran hanya jalan saat development, dan hanya untuk pemilik pesanan.
Di production tombol itu mati kecuali `ALLOW_PAYMENT_SIMULATION="true"` diisi. Webhook DOKU di production
selalu memeriksa tanda tangan dan butuh `DOKU_SECRET_KEY` yang asli.

## Catatan deploy

- `JWT_SECRET` wajib diisi di production. Aplikasi menolak start tanpa itu.
- Foto produk yang diunggah admin disimpan di `public/uploads`. Di hosting dengan disk sementara
  (misalnya Railway tanpa volume) foto akan hilang saat deploy ulang. Pakai volume atau penyimpanan objek.
