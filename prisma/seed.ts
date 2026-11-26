import { PrismaClient, Role, ProductType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Memulai seeding database ShofieFlower...');

  const passwordHash = await bcrypt.hash('password123', 10);

  const owner = await prisma.user.upsert({
    where: { email: 'owner@shofieflower.com' },
    update: {},
    create: {
      name: 'Owner ShofieFlower',
      email: 'owner@shofieflower.com',
      phone: '081270001111',
      password: passwordHash,
      role: Role.OWNER,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@shofieflower.com' },
    update: {},
    create: {
      name: 'Admin Operasional',
      email: 'admin@shofieflower.com',
      phone: '081270002222',
      password: passwordHash,
      role: Role.ADMIN,
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: 'mahasiswa@uin-suska.ac.id' },
    update: {},
    create: {
      name: 'Zainurohman Al Arif',
      email: 'mahasiswa@uin-suska.ac.id',
      phone: '081270003333',
      password: passwordHash,
      role: Role.CUSTOMER,
    },
  });

  await prisma.cart.upsert({
    where: { user_id: customer.user_id },
    update: {},
    create: {
      user_id: customer.user_id,
    },
  });

  const catBuket = await prisma.category.upsert({
    where: { slug: 'buket-bunga-uang' },
    update: {},
    create: { name: 'Buket Bunga & Uang', slug: 'buket-bunga-uang' },
  });

  const catPapan = await prisma.category.upsert({
    where: { slug: 'papan-bunga' },
    update: {},
    create: { name: 'Papan Bunga & Papan Wisuda', slug: 'papan-bunga' },
  });

  const catSewa = await prisma.category.upsert({
    where: { slug: 'sewa-perlengkapan-wisuda' },
    update: {},
    create: { name: 'Sewa Perlengkapan Wisuda', slug: 'sewa-perlengkapan-wisuda' },
  });

  const catAtribut = await prisma.category.upsert({
    where: { slug: 'slempang-hadiah' },
    update: {},
    create: { name: 'Slempang & Hadiah Wisuda', slug: 'slempang-hadiah' },
  });

  await prisma.product.deleteMany();

  await prisma.product.create({
    data: {
      category_id: catBuket.category_id,
      name: 'Buket Bunga Wisuda Pink Sage Elegance',
      description:
        'Rangkaian bunga mawar pink premium, baby breath, dan daun eucalyptus dengan wrapping kertas cellophane waterproof. Cocok untuk momen sidang dan wisuda UIN Suska Riau.',
      price: 135000,
      image: '/images/products/buket-bunga-wisuda.jpg',
      product_type: ProductType.READY_STOCK,
      is_customizable: true,
      custom_rules: {
        allow_money_bouquet: true,
        denominations: [10000, 20000, 50000, 100000],
        crafting_fee_per_10_sheets: 35000,
        base_crafting_fee: 45000,
        wrapping_colors: ['Dusty Pink', 'Sage Green', 'Cream Gold', 'Hitam Elegan'],
        allow_greeting_card: true,
      },
      stock_availability: 25,
    },
  });

  await prisma.product.create({
    data: {
      category_id: catBuket.category_id,
      name: 'Buket Uang Custom Kipas & Bunga Artificial',
      description:
        'Buket uang tunai asli yang dirangkai rapi membentuk kipas mewah dengan hiasan bunga artificial dan kartu ucapan gratis. Nominal pecahan dan jumlah lembar bebas dipilih.',
      price: 85000,
      image: '/images/products/buket-uang-custom.jpg',
      product_type: ProductType.PRE_ORDER,
      is_customizable: true,
      custom_rules: {
        allow_money_bouquet: true,
        denominations: [5000, 10000, 20000, 50000, 100000],
        crafting_fee_per_10_sheets: 25000,
        base_crafting_fee: 25000,
        wrapping_colors: ['Soft Pink', 'Emerald Green', 'Maroon', 'White Pearl'],
        allow_greeting_card: true,
      },
      stock_availability: 50,
    },
  });

  await prisma.product.create({
    data: {
      category_id: catPapan.category_id,
      name: 'Papan Bunga Ucapan Selamat & Sukses (Single)',
      description:
        'Papan bunga ukuran standar 2x1.25 meter dengan rangkaian bunga segar penuh di bagian atas dan bawah. Gratis pengiriman area Panam & Kampus UIN Suska.',
      price: 350000,
      image: '/images/products/papan-bunga-ucapan.jpg',
      product_type: ProductType.PRE_ORDER,
      is_customizable: true,
      custom_rules: {
        allow_money_bouquet: false,
        board_upgrades: [
          { label: 'Ukuran Standar (Single)', extra_price: 0 },
          { label: 'Ukuran Besar (Double Gandeng)', extra_price: 300000 },
        ],
        required_fields: ['Kalimat Ucapan', 'Nama Penerima & Gelar', 'Nama Pengirim'],
      },
      stock_availability: 15,
    },
  });

  await prisma.product.create({
    data: {
      category_id: catSewa.category_id,
      name: 'Sewa Set Toga Wisuda Lengkap (Jubah, Topi, Kerah)',
      description:
        'Penyewaan set toga wisuda bahan gabardine tebal tidak mudah kusut, sudah termasuk topi toga dan kerah. Barang selalu di-laundry steril setelah setiap pemakaian.',
      price: 75000,
      image: '/images/products/sewa-set-toga.jpg',
      product_type: ProductType.RENTAL,
      is_customizable: false,
      stock_availability: 30,
      variants: {
        create: [
          { size_or_type: 'Ukuran S', stock_qty: 6 },
          { size_or_type: 'Ukuran M', stock_qty: 10 },
          { size_or_type: 'Ukuran L', stock_qty: 8 },
          { size_or_type: 'Ukuran XL', stock_qty: 6 },
        ],
      },
    },
  });

  await prisma.product.create({
    data: {
      category_id: catSewa.category_id,
      name: 'Sewa Jas Formal Wisuda Slimfit Hitam + Dasi',
      description:
        'Paket sewa jas formal pria warna hitam pekat potongan slimfit lengkap dengan dasi panjang/kupu-kupu. Cocok untuk sidang skripsi, yudisium, dan wisuda.',
      price: 90000,
      image: '/images/products/sewa-jas-wisuda.jpg',
      product_type: ProductType.RENTAL,
      is_customizable: false,
      stock_availability: 20,
      variants: {
        create: [
          { size_or_type: 'Size M (BB 50-60 kg)', stock_qty: 6 },
          { size_or_type: 'Size L (BB 61-72 kg)', stock_qty: 8 },
          { size_or_type: 'Size XL (BB 73-85 kg)', stock_qty: 6 },
        ],
      },
    },
  });

  await prisma.product.create({
    data: {
      category_id: catAtribut.category_id,
      name: 'Slempang Wisuda Beludru Bordir Nama & Gelar',
      description:
        'Slempang wisuda kain beludru halus dua lapis dengan bordir komputer rapi dan list pita gold/silver. Pengerjaan kilat 1 hari jadi.',
      price: 65000,
      image: '/images/products/slempang-wisuda.jpg',
      product_type: ProductType.PRE_ORDER,
      is_customizable: true,
      custom_rules: {
        allow_money_bouquet: false,
        fabric_colors: ['Hitam', 'Maroon', 'Navy', 'Hijau Botol', 'Pink'],
        font_colors: ['Gold', 'Silver'],
        extra_options: [
          { label: 'Tambah Logo Kampus Bordir', extra_price: 15000 },
          { label: 'Layanan Express 6 Jam Jadi', extra_price: 20000 },
        ],
      },
      stock_availability: 100,
    },
  });

  console.log('Seeding selesai!');
}

main()
  .catch((e) => {
    console.error('Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });