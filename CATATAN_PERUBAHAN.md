# Catatan perubahan (penyempurnaan kode)

## Bug yang diperbaiki

- **Pesanan tidak bisa dibuat.** `app/api/orders/create` menulis kolom `subtotal` yang tidak ada di tabel `order_items`, jadi Prisma menolak setiap checkout. Subtotal sekarang dihitung dari `price`, `extra_cost`, dan `qty` (halaman pembayaran ikut diperbaiki).
- **Analitik owner error saat dikompilasi.** Nama variabel `totalCompletedOrOverdueRentals` salah ketik di `api/owner/analytics`.
- `Navbar` di halaman riwayat pesanan dan detail produk tidak menerima data pengguna (error tipe, menu salah tampil).
- Tipe tooltip Recharts di dashboard owner.
- Sidebar owner memakai menu admin, sehingga setiap klik memantul ke halaman login.
- `middleware.ts` diganti nama menjadi `proxy.ts` (konvensi baru Next 16).

## Celah keamanan yang ditutup

- **Webhook DOKU:** siapa pun bisa mengirim `sandbox_simulate: true` dan menandai pesanan orang lain lunas. Simulasi sekarang hanya aktif saat development (atau `ALLOW_PAYMENT_SIMULATION=true`) dan hanya untuk pemilik pesanan. Di production tanda tangan selalu diperiksa dan dibandingkan dengan `timingSafeEqual`.
- **Harga custom bisa dimanipulasi:** server dulu memercayai `extra_cost` dari browser (bisa diisi 0 atau negatif). Sekarang dihitung ulang di server dari `custom_rules` produk, dan pilihan yang tidak ada di aturan ditolak.
- `JWT_SECRET` punya nilai bawaan yang tertulis di kode. Sekarang production menolak start tanpa env itu.
- Upload foto: ekstensi file diambil dari nama buatan pengguna. Sekarang dari tipe MIME yang divalidasi, plus batas 5 MB.
- CSV laporan: nama pelanggan yang diawali `=` atau `@` bisa jadi formula di Excel. Sel CSV sekarang dinetralkan.
- Hak akses mengikuti Tabel 2.21 proposal: owner hanya memantau. Endpoint tulis admin (produk, kategori, pesanan, sewa, upload) khusus ADMIN, dan analitik khusus OWNER.
- Validasi lebih ketat: email, nomor WhatsApp, kata sandi minimal 8 karakter, status pesanan, jumlah item.

## Fitur baru

**Admin**
- Halaman kategori: tambah, ubah nama, hapus (ditolak bila masih dipakai produk). Slug kini unik tanpa angka acak.
- Halaman pengiriman dan resi: antrean pesanan lunas, isi kurir dan resi, tandai dikirim, ubah resi, tandai selesai.

**Pelanggan**
- Halaman `/profile`: ubah nama dan WhatsApp, ganti kata sandi, kelola alamat tersimpan (jadikan utama, hapus).
- Checkout: alamat utama mengisi formulir otomatis, pilih alamat tersimpan, centang untuk menyimpan alamat baru.
- Custom request berbasis aturan produk. Sebelumnya form memakai konstanta tetap dan mengabaikan `custom_rules`, jadi papan bunga dan slempang tidak punya opsi. Sekarang tiap produk menampilkan opsinya sendiri (ukuran papan, warna kain dan tulisan, layanan tambahan, isian wajib, hiasan uang) dengan rincian biaya langsung.

**Owner**
- Menu sendiri: analisis, laporan, sewa jatuh tempo.
- Laporan penjualan dengan rentang tanggal, ringkasan, dan unduh CSV dari server.
- Sewa jatuh tempo (hanya lihat) dengan tombol pengingat WhatsApp.

## Perubahan database (perlu migrasi)

Tabel baru `addresses`. Jalankan `npx prisma migrate deploy`. Migrasinya ada di
`prisma/migrations/20261128000000_add_addresses`.

## Hal yang perlu kamu tahu

- Jasa rangkai hiasan uang kini mengikuti `base_crafting_fee` dan `crafting_fee_per_10_sheets` di data produk (contoh seed: Rp45.000 + Rp35.000 per 10 lembar). Dulu tetap Rp50.000.
- Dibersihkan dari dependensi: `pg`, `jsonwebtoken`, `@types/jsonwebtoken`, `@prisma/cli-engine`, `dotenv` (tidak dipakai).
- `.env.example` sebelumnya masih PostgreSQL, sekarang MySQL. File `.env` asli tidak ikut dikirim.

## Yang sudah dan belum diuji

Sudah: `tsc` tanpa error, `next build` lolos (dengan font Google disubstitusi karena sandbox tanpa internet), logika harga custom dan sanitasi CSV diuji dengan skrip.
Belum: dijalankan dengan MySQL sungguhan dan DOKU sandbox, karena keduanya tidak tersedia di lingkungan penyusunan. Coba alur ini di laptopmu: daftar, tambah produk custom ke keranjang, checkout dengan simpan alamat, simulasi bayar, lalu proses sebagai admin dan lihat laporan sebagai owner.
- ESLint masih melaporkan aturan baru `react-hooks/set-state-in-effect` pada pola fetch-di-useEffect (juga di kode lama seperti keranjang dan checkout). Ini peringatan gaya React, bukan bug runtime.

---

# Pembaruan katalog (18 foto, harga WhatsApp Bisnis, opsi paket)

- 18 foto katalog ada di `public/images/products/` dengan nama huruf kecil dan tanda hubung. Gambar Hero di `app/page.tsx` tidak disentuh.
- `custom_rules.package_options`: pilih satu paket dengan harga berbeda, tampil sebagai tombol (misalnya `20 Tangkai, Rp150.000`). Total di halaman detail berubah langsung, dan server menghitung ulang saat masuk keranjang. Paket wajib dipilih, nama paket yang tidak ada di aturan ditolak.
- Kolom baru `product_variants.additional_price` (migrasi `20261129000000_add_variant_price`). Sebelumnya varian sewa tidak punya harga, sehingga Sewa Papan Akrilik (Rp60.000) tidak bisa dibedakan dari Papan Standar (Rp50.000). Harga varian ikut dihitung di keranjang dan pembuatan pesanan.
- `prisma/seed.ts`: 5 kategori dan 18 produk sesuai pengelompokan. Akun owner, admin, dan mahasiswa tetap. Produk lama yang sudah punya riwayat pesanan tidak dihapus (dilaporkan di log).
- Money Bouquet: jasa rangkai sudah termasuk di harga model, jadi biaya per 10 lembar diset 0. Yang ditambahkan ke total hanya nominal uang yang dipilih.

Item katalog yang tidak punya foto di 18 file, dimasukkan sebagai opsi paket di produk terdekat:
Hampers Jilbab 1/3/biasa (di Buket Snack), Balon PVC Custom Boneka dan Elegan Jumbo (di Flower With Doll), Request Jam Custom (di Medali dan Plakat), Money Bouquet 20 Lembar (di Money Bouquet).
Tidak dimasukkan: Sewa Box Mahar (Rp200.000) dan Edelweis In Box (harganya tidak terbaca di screenshot).

## Cara memasang
```
npx prisma migrate deploy
npx prisma generate
npx prisma db seed
```
Jalankan `migrate deploy` dulu, karena seed memakai kolom `additional_price`.

## Revisi 30 Nov 2026 (6 poin)
1. Hero: kartu kanan memakai `public/Foto-toko.jpg` dengan fallback `onError` (components/FallbackImage.tsx).
2. Deskripsi produk di prisma/seed.ts dipersingkat 1–2 kalimat. Jalankan `npx prisma db seed` untuk menerapkan.
3. Opsi paket punya thumbnail `w-10 h-10 rounded-lg`. Foto dibaca dari properti `image` opsi atau `/images/options/<slug-opsi>.jpg` (daftar nama file: public/images/options/README.md). Bila foto ada, tampil juga sebagai preview utama.
4. Upload Foto Referensi (opsional) di detail produk kustom: `POST /api/upload/reference` (wajib login, JPG/PNG/WEBP, maks 5 MB, cek magic-bytes, nama UUID). Kolom baru `reference_image` di `cart_items` & `order_items` (migrasi `20261130000000_add_reference_image`). Tampil di keranjang, pesanan customer, dan pesanan admin. File disajikan lewat `/api/files/...` dari `UPLOAD_DIR` (di Railway arahkan ke Volume, mis. `/data/uploads`). Upload foto produk admin ikut dipindah ke jalur ini.
5. Minimal sewa: tanggal selesai >= tanggal mulai + 3 hari (lib/rental.ts). UI mengisi/menggeser otomatis; divalidasi lagi di API ketersediaan, keranjang, dan pembuatan pesanan. Tagihan tetap dihitung inklusif (H+3 = 4 hari tagihan).
6. Tombol WhatsApp melayang kiri-bawah di beranda (components/WhatsAppFloat.tsx, nomor di konstanta `OWNER_WA_NUMBER`).

## Konfirmasi admin untuk pesanan dengan foto referensi
- Pesanan yang membawa foto referensi berstatus `MENUNGGU_KONFIRMASI`; customer belum bisa membayar. Aturannya ada di `lib/order-review.ts`.
- Admin (halaman Pesanan) memilih SETUJUI (lanjut `MENUNGGU_PEMBAYARAN`) atau TOLAK/BATALKAN dengan alasan (`orders.admin_note`), yang tampil ke customer di halaman Pesanan Saya.
- Pembatalan melepas jadwal sewa (rental_bookings) agar tanggalnya bisa dipesan lagi.
- Migrasi baru: `20261130010000_add_order_review`.

## Perbaikan login
- Login kini kembali ke halaman tujuan (`?redirect=/cart`), admin ke `/admin`, owner ke `/owner/dashboard`, dan memuat ulang penuh agar cookie login terbaca.

## Deskripsi jenis & warna, serta jarak lewat jalan
- Setiap opsi paket kini punya deskripsi singkat (lib/option-info.ts, berdasarkan foto). Admin bisa menimpa lewat properti `description` pada opsi di custom_rules.
- Pilihan warna (wrapping, kain, tulisan) menampilkan keterangan warna yang dipilih.
- Aturan baru `flower_types` (pilih jenis bunga: Mawar, Tulip, Bunga Matahari, Carnation, Lily, Edelweis), dipasang di Bouquet Skripsi Custom. Jalankan `npx prisma db seed` untuk menerapkannya.
- Ongkir kini memakai jarak rute jalan dari OSRM (lib/shipping.ts), jalurnya digambar di peta checkout. Bila OSRM tidak bisa dijangkau, otomatis memakai perkiraan garis lurus x 1,25 dan diberi label "perkiraan". Variabel opsional `OSRM_BASE_URL` untuk server OSRM sendiri.
