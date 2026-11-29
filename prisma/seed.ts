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

  // ---------------------------------------------------------------------------
  // Katalog ShofieFlower: 5 kategori, 18 produk (harga dari katalog WhatsApp Bisnis)
  // ---------------------------------------------------------------------------

  /** Opsi paket: harga mutlak di katalog -> selisih dari harga dasar produk. */
  const packages = (base: number, items: Array<[string, number]>) =>
    items.map(([label, price]) => ({ label, extra_price: price - base }));

  const categoryDefs = [
    { slug: 'buket-bunga-boneka', name: 'Buket Bunga & Boneka' },
    { slug: 'buket-uang', name: 'Buket Uang Custom' },
    { slug: 'buket-snack', name: 'Buket & Cake Snack' },
    { slug: 'papan-dekor', name: 'Papan Bunga, Kaca & Dekor' },
    { slug: 'sewa-atribut', name: 'Sewa Toga, Papan & Atribut Wisuda' },
  ];

  const cat: Record<string, number> = {};
  for (const c of categoryDefs) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name },
      create: c,
    });
    cat[c.slug] = row.category_id;
  }

  // Bersihkan produk lama. Produk yang sudah punya riwayat pesanan tidak dihapus
  // agar data transaksi tetap utuh (hanya dilaporkan di log).
  const oldProducts = await prisma.product.findMany({
    select: { product_id: true, name: true, _count: { select: { order_items: true } } },
  });
  for (const p of oldProducts) {
    if (p._count.order_items > 0) {
      console.warn(`Dilewati (punya riwayat pesanan): ${p.name}`);
      continue;
    }
    await prisma.product.delete({ where: { product_id: p.product_id } });
  }
  // Hapus kategori lama yang sudah kosong
  const keepSlugs = categoryDefs.map((c) => c.slug);
  await prisma.category.deleteMany({
    where: { slug: { notIn: keepSlugs }, products: { none: {} } },
  });

  const WRAP = ['Dusty Pink', 'Sage Green', 'Cream Gold', 'Hitam Elegan', 'Biru Navy', 'Putih'];
  const IMG = '/images/products/';

  // 1. Koleksi buket bunga & artificial
  const koleksi = packages(15000, [
    ['Round Bouquet Kriwil Small', 15000],
    ['Bouquet 3 Tangkai', 30000],
    ['Bouquet 3 Tangkai Set B', 35000],
    ['Round Bucket B', 35000],
    ['Butterfly Flower 1', 40000],
    ['Round Bucket Sedang', 65000],
    ['Flower in Mug', 75000],
    ['Round Bouquet Kriwil Medium', 85000],
    ['Sun Flower Boll', 85000],
    ['Handheld Flower Box 2', 85000],
    ['Handheld Flower Box', 95000],
    ['Buket Thumbelina Sedang', 100000],
    ['Bouquet Teletabis', 100000],
    ['Sun Flower II', 100000],
    ['Round Bouquet 1 Layer', 100000],
    ['Butterfly Bouquet + Tumblr Rainbow', 100000],
    ['Req Rose With Snow', 120000],
    ['Bouquet Artificial Mix Cello Hologram', 120000],
    ['Round Bouquet Bowl', 150000],
    ['Bouquet Satin Custom', 150000],
    ['Round Bouquet Satin', 150000],
    ['Black Series Tille', 150000],
    ['Black Theme Bouquet', 150000],
    ['Bouquet Pipe Cleaner', 150000],
    ['Round Bouquet Mix Flower', 150000],
    ['Round Bouquet Fan', 150000],
    ['Bouquet Thumbelina Simple', 150000],
    ['Sun Flower Jute Jumbo', 150000],
    ['Kicau Mania Flower', 180000],
    ['Bouquet Mix Hologram', 180000],
    ['Round Bouquet Artificial', 200000],
    ['Lunaria Annua Flower', 200000],
    ['Bouquet Jumbo 2 Sides', 200000],
    ['Round Bouquet Jute Korean', 220000],
    ['Round Bouquet Satin Kriwil (Jumbo)', 250000],
    ['Barbie Flower', 250000],
    ['Bucket Jumbo Custom', 300000],
  ]);

  const products: Array<{
    data: Parameters<typeof prisma.product.create>[0]['data'];
  }> = [];

  const add = (data: Parameters<typeof prisma.product.create>[0]['data']) => products.push({ data });

  add({
    category_id: cat['buket-bunga-boneka'],
    name: 'Koleksi Buket Bunga & Artificial',
    description:
      'Koleksi buket bunga untuk wisuda dan hadiah, dari buket kecil Rp15.000 sampai Bucket Jumbo Rp300.000. Pilih modelnya lewat tombol paket, harga menyesuaikan otomatis. Warna bunga dan wrapping bisa diminta. Variasi: Round Bouquet Kriwil Small (15k), Bouquet 3 Tangkai (30k-35k), Round Bucket B (35k), Butterfly Flower 1 (40k), Round Bucket Sedang (65k), Flower in Mug (75k), Round Bouquet Kriwil Medium (85k), Sun Flower Boll (85k), Handheld Flower Box (85k-95k), Buket Thumbelina Sedang (100k), Bouquet Teletabis (100k), Sun Flower II (100k), Round Bouquet 1 Layer (100k), Butterfly Bouquet + Tumblr Rainbow (100k), Req Rose With Snow (120k), Bouquet Artificial Mix Cello Hologram (120k), Round Bouquet Bowl (150k), Bouquet Satin / Satin Custom / Satin Kriwil (150k-250k), Black Series Tille / Black Theme (150k), Bouquet Pipe Cleaner (150k), Round Bouquet Mix Flower (150k), Round Bouquet Fan (150k), Bouquet Thumbelina Simple (150k), Sun Flower Jute Jumbo (150k), Kicau Mania Flower (180k), Bouquet Mix Hologram (180k), Round Bouquet Artificial (200k), Lunaria Annua Flower (200k), Bouquet Jumbo 2 Sides (200k), Round Bouquet Jute Korean (220k), Barbie Flower (250k), Bucket Jumbo Custom (300k).',
    price: 15000,
    image: IMG + 'bunga.jpg',
    product_type: ProductType.READY_STOCK,
    is_customizable: true,
    custom_rules: { package_options: koleksi, wrapping_colors: WRAP, allow_greeting_card: true },
    stock_availability: 50,
  });

  add({
    category_id: cat['buket-bunga-boneka'],
    name: 'Bouquet Skripsi Custom (15-100 Tangkai)',
    description:
      'Bouquet Skripsi Custom. Harga sudah termasuk jasa bikin bunga dan buketnya. Pilihan jumlah tangkai: 15 tangkai (100k), 20 tangkai (150k), 30 tangkai (200k), 40 tangkai (250k), 50 tangkai (300k), 60 tangkai (350k), 70 tangkai (400k), 80 tangkai (450k), 90 tangkai (500k), 100 tangkai (550k).',
    price: 100000,
    image: IMG + 'bunga-bouquet-skripsi.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: {
      package_options: [
        { label: '15 Tangkai', extra_price: 0 },
        { label: '20 Tangkai', extra_price: 50000 },
        { label: '30 Tangkai', extra_price: 100000 },
        { label: '40 Tangkai', extra_price: 150000 },
        { label: '50 Tangkai', extra_price: 200000 },
        { label: '60 Tangkai', extra_price: 250000 },
        { label: '70 Tangkai', extra_price: 300000 },
        { label: '80 Tangkai', extra_price: 350000 },
        { label: '90 Tangkai', extra_price: 400000 },
        { label: '100 Tangkai', extra_price: 450000 },
      ],
      wrapping_colors: WRAP,
      allow_greeting_card: true,
    },
    stock_availability: 100,
  });

  add({
    category_id: cat['buket-bunga-boneka'],
    name: 'Buket Bunga Boneka (Flower With Doll)',
    description:
      'Koleksi buket bunga boneka untuk wisuda dan hadiah (bisa request warna bunga dan cellophane): Bouquet Ball With Doll (35k), Trophy Doll (40k), Flower With Doll (85k), Rose Flower White Doll (100k), Rose Flower x Doll Jumbo (350k). Tersedia juga Balon PVC Custom Boneka (150k) dan Balon PVC Elegan Jumbo (200k, sudah termasuk handuk dan bunga).',
    price: 35000,
    image: IMG + 'bunga-doll.jpg',
    product_type: ProductType.READY_STOCK,
    is_customizable: true,
    custom_rules: {
      package_options: packages(35000, [
        ['Bouquet Ball With Doll', 35000],
        ['Trophy Doll', 40000],
        ['Flower With Doll', 85000],
        ['Rose Flower White Doll', 100000],
        ['Balon PVC Custom Boneka', 150000],
        ['Balon PVC Elegan Jumbo', 200000],
        ['Rose Flower x Doll Jumbo', 350000],
      ]),
      wrapping_colors: WRAP,
      allow_greeting_card: true,
    },
    stock_availability: 30,
  });

  add({
    category_id: cat['buket-bunga-boneka'],
    name: 'Single Flower, Jedai & Cone Flower Box',
    description:
      'Bunga satuan dan cone box ekonomis (bebas request warna): Single Flower (5k), Jedai Flower (10k), Single Flower In Plate (15k), Single Flower In Box (15k), Flower in Box Mika (15k).',
    price: 5000,
    image: IMG + 'cone-flower.jpg',
    product_type: ProductType.READY_STOCK,
    is_customizable: true,
    custom_rules: {
      package_options: packages(5000, [
        ['Single Flower', 5000],
        ['Jedai Flower', 10000],
        ['Single Flower In Plate', 15000],
        ['Single Flower In Box', 15000],
        ['Flower in Box Mika', 15000],
      ]),
      wrapping_colors: WRAP,
    },
    stock_availability: 100,
  });

  add({
    category_id: cat['buket-bunga-boneka'],
    name: 'Boneka Tabung Imut & Edelweis Tabung',
    description:
      'Souvenir wisuda dan hadiah estetik dalam kemasan tabung transparan: Edelweis Tabung (35k) dan Boneka Tabung Imut (40k).',
    price: 35000,
    image: IMG + 'boneka-tabung.jpg',
    product_type: ProductType.READY_STOCK,
    is_customizable: true,
    custom_rules: {
      package_options: packages(35000, [
        ['Edelweis Tabung', 35000],
        ['Boneka Tabung Imut', 40000],
      ]),
    },
    stock_availability: 100,
  });

  add({
    category_id: cat['buket-uang'],
    name: 'Money Bouquet Custom (Buket Uang, Kipas, Bulat & Garland)',
    description:
      'Jasa rangkai buket uang custom. Harga jasa dan bunga belum termasuk nominal uang tunai (bisa request warna): Money Bouquet 10 Lembar Simple (50k), Money Garland (75k), Fan Shaped Money Bouquet / Money Bouquet Jute / Bulat / Round With Money / 20 Lembar (110k), Round Bouquet Satin + Money (120k), Money Bouquet In Box (150k), Money Bouquet 50 Lembar Jumbo (250k), Money Bouquet Jumbo Mix Artificial (350k). Pilih pecahan dan jumlah lembar uang di bawah, nominalnya ditambahkan ke total.',
    price: 50000,
    image: IMG + 'bunga-boquet-duit.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: {
      allow_money_bouquet: true,
      denominations: [5000, 10000, 20000, 50000, 100000],
      // Jasa rangkai sudah ada di harga model, jadi tidak ditambah lagi per lembar.
      base_crafting_fee: 0,
      crafting_fee_per_10_sheets: 0,
      package_options: packages(50000, [
        ['Money Bouquet 10 Lembar Simple', 50000],
        ['Money Garland', 75000],
        ['Fan Shaped Money Bouquet', 110000],
        ['Money Bouquet Jute', 110000],
        ['Money Bouquet Bulat', 110000],
        ['Round Bouquet With Money', 110000],
        ['Money Bouquet 20 Lembar', 110000],
        ['Round Bouquet Satin + Money', 120000],
        ['Money Bouquet In Box', 150000],
        ['Money Bouquet 50 Lembar Jumbo', 250000],
        ['Money Bouquet Jumbo Mix Artificial', 350000],
      ]),
      wrapping_colors: WRAP,
      allow_greeting_card: true,
    },
    stock_availability: 100,
  });

  add({
    category_id: cat['buket-snack'],
    name: 'Buket Snack, Parcel & Bucket Rokok',
    description:
      'Aneka buket snack dan hampers (bisa request warna dan isian): Snack Candy Small / Snack Wafer (30k), Hampers Jilbab 1 (30k), Snack Box / Snack Fan (35k), Hampers Jilbab 3 (45k), Snack Parcel In Bag / Snack Love Momo / Snack Box Jumbo / Hampers Jilbab (50k), Snack Beng2 / Snack Love Jumbo (80k), Bucket Rokok (85k, belum termasuk rokok), Snack Custom (100k).',
    price: 30000,
    image: IMG + 'bunga-snack.jpg',
    product_type: ProductType.READY_STOCK,
    is_customizable: true,
    custom_rules: {
      package_options: packages(30000, [
        ['Snack Candy Small', 30000],
        ['Snack Wafer', 30000],
        ['Hampers Jilbab 1', 30000],
        ['Snack Box', 35000],
        ['Snack Fan', 35000],
        ['Hampers Jilbab 3', 45000],
        ['Snack Parcel In Bag', 50000],
        ['Snack Love Momo', 50000],
        ['Snack Box Jumbo', 50000],
        ['Hampers Jilbab', 50000],
        ['Snack Beng2', 80000],
        ['Snack Love Jumbo', 80000],
        ['Bucket Rokok (belum termasuk rokok)', 85000],
        ['Snack Custom', 100000],
      ]),
      wrapping_colors: WRAP,
    },
    stock_availability: 50,
  });

  add({
    category_id: cat['buket-snack'],
    name: 'Snack Cake Tart Custom',
    description:
      'Snack Cake 1 tingkat dengan hiasan topper ucapan dan pita elegan. Bisa request varian wafer dan warna tema.',
    price: 50000,
    image: IMG + 'snack-cake.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: { wrapping_colors: ['Pink Pastel', 'Biru Pastel', 'Hitam Gold', 'Putih Silver'], allow_greeting_card: true },
    stock_availability: 30,
  });

  add({
    category_id: cat['papan-dekor'],
    name: 'Papan Bunga Ucapan (Besar & 2 Gandeng)',
    description:
      'Papan bunga ucapan selamat dan sukses (bisa request warna bunga dan susunan kalimat): Papan Besar warna silver/merah (170k), Papan Bunga Besar Custom (200k), Papan Bunga 2 Gandeng (350k).',
    price: 170000,
    image: IMG + 'papan-bunga.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: {
      board_upgrades: [
        { label: 'Papan Besar Silver/Merah', extra_price: 0 },
        { label: 'Papan Bunga Besar Custom', extra_price: 30000 },
        { label: 'Papan Bunga 2 Gandeng', extra_price: 180000 },
      ],
      required_fields: ['Kalimat Ucapan', 'Nama Penerima & Gelar', 'Nama Pengirim'],
    },
    stock_availability: 20,
  });

  add({
    category_id: cat['papan-dekor'],
    name: 'Papan Bunga Rustic',
    description:
      'Papan bunga kayu rustic bulat dengan rangkaian bunga artificial estetik. Bisa request warna bunga dan tulisan bacaan.',
    price: 150000,
    image: IMG + 'papan-bunga-rustic.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: { required_fields: ['Tulisan Bacaan'], wrapping_colors: ['Biru', 'Pink', 'Putih', 'Hijau Sage'] },
    stock_availability: 20,
  });

  add({
    category_id: cat['papan-dekor'],
    name: 'Papan Kaca & Papan Kaca Gantung',
    description:
      'Papan ucapan kaca modern (bisa request warna bunga dan tulisan): Papan Kaca Standing (100k) dan Papan Kaca Gantung (110k).',
    price: 100000,
    image: IMG + 'papan-kaca.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: {
      board_upgrades: [
        { label: 'Papan Kaca Standing', extra_price: 0 },
        { label: 'Papan Kaca Gantung', extra_price: 10000 },
      ],
      required_fields: ['Tulisan di Papan'],
    },
    stock_availability: 20,
  });

  add({
    category_id: cat['papan-dekor'],
    name: 'Dekorasi Birthday, Tunangan & Perpisahan',
    description:
      'Paket dekorasi backdrop acara ulang tahun, tunangan/lamaran, dan perpisahan. Bisa request tema warna bunga dan tulisan.',
    price: 500000,
    image: IMG + 'dekor-birthday.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: { required_fields: ['Tema & Warna', 'Tulisan di Backdrop'] },
    stock_availability: 5,
  });

  add({
    category_id: cat['sewa-atribut'],
    name: 'Frame 3D LED Edelweis & Mahar Komplit 10R',
    description:
      'Frame 3D Premium Komplit ukuran 10R dilengkapi lampu LED dan bunga edelweis. Bisa request desain/tema (Birthday, Wisuda, Wedding) serta bacaan.',
    price: 120000,
    image: IMG + 'frame-3d.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: { required_fields: ['Desain / Tema', 'Tulisan Bacaan'] },
    stock_availability: 20,
  });

  add({
    category_id: cat['sewa-atribut'],
    name: 'Medali Custom + Resin & Plakat Kaca',
    description:
      'Medali dan plakat custom untuk wisuda, lomba, dan kenang-kenangan: Medali Resin / Medali Custom+Resin (1-10 pcs Rp20.000/pcs, 11 pcs ke atas lebih hemat), Plakat Kaca Request (65k), Plakat Kaca Custom + Box (110k). Tersedia juga Request Jam Custom (65k, bisa request gambar).',
    price: 20000,
    image: IMG + 'medali-custom.png',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: {
      package_options: packages(20000, [
        ['Medali Custom + Resin', 20000],
        ['Plakat Kaca Request', 65000],
        ['Request Jam Custom', 65000],
        ['Plakat Kaca Custom + Box', 110000],
      ]),
      required_fields: ['Desain / Tulisan yang Diminta'],
    },
    stock_availability: 100,
  });

  add({
    category_id: cat['sewa-atribut'],
    name: 'Selempang Kalung Wisuda Bordir',
    description:
      'Selempang kalung lapis puring rapi dengan bordir nama dan gelar wisuda. Bisa request warna kain beludru dan warna benang.',
    price: 65000,
    image: IMG + 'selempang-kalung.jpg',
    product_type: ProductType.PRE_ORDER,
    is_customizable: true,
    custom_rules: {
      fabric_colors: ['Hitam', 'Maroon', 'Navy', 'Hijau Botol', 'Pink'],
      font_colors: ['Gold', 'Silver'],
      required_fields: ['Nama & Gelar yang Dibordir'],
    },
    stock_availability: 100,
  });

  const rental = (
    category: string,
    name: string,
    description: string,
    price: number,
    image: string,
    variants: Array<{ size_or_type: string; stock_qty: number; additional_price?: number }>
  ) =>
    add({
      category_id: cat[category],
      name,
      description,
      price,
      image: IMG + image,
      product_type: ProductType.RENTAL,
      is_customizable: false,
      stock_availability: variants.reduce((n, v) => n + v.stock_qty, 0),
      variants: { create: variants.map((v) => ({ additional_price: 0, ...v })) },
    });

  rental(
    'sewa-atribut',
    'Sewa Toga UIN Suska S1 Lengkap',
    'Sewa Toga UIN Suska Riau jenjang S1 lengkap. Syarat pengambilan baju berlaku. Wajib menjaga kebersihan dan ketepatan waktu pengembalian.',
    40000,
    'sewa-toga.jpg',
    [
      { size_or_type: 'S', stock_qty: 6 },
      { size_or_type: 'M', stock_qty: 10 },
      { size_or_type: 'L', stock_qty: 8 },
      { size_or_type: 'XL', stock_qty: 6 },
    ]
  );

  rental(
    'sewa-atribut',
    'Sewa Papan Ucapan & Papan Akrilik',
    'Sewa papan ucapan dan papan akrilik standing (bebas request warna bunga dan tulisan bacaan): Sewa Papan (50k) dan Sewa Papan Akrilik (60k).',
    50000,
    'sewa-papan.jpg',
    [
      { size_or_type: 'Sewa Papan Standar', stock_qty: 8 },
      { size_or_type: 'Sewa Papan Akrilik', stock_qty: 6, additional_price: 10000 },
    ]
  );

  rental(
    'sewa-atribut',
    'Sewa Mirror Flower Standing',
    'Sewa cermin standing berhias rangkaian bunga untuk foto wisuda dan acara spesial. Bisa request warna bunga dan tulisan di cermin.',
    70000,
    'mirror-flower.jpg',
    [
      { size_or_type: 'Mirror Flower Pink', stock_qty: 3 },
      { size_or_type: 'Mirror Flower Putih/Cream', stock_qty: 3 },
      { size_or_type: 'Mirror Flower Biru', stock_qty: 3 },
    ]
  );

  for (const { data } of products) {
    await prisma.product.create({ data });
  }
  console.log(`Katalog terpasang: ${categoryDefs.length} kategori, ${products.length} produk.`);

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
