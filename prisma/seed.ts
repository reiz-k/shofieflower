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
  const FLOWERS = ['Mawar', 'Tulip', 'Bunga Matahari', 'Carnation', 'Lily', 'Edelweis'];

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
      'Buket bunga untuk wisuda dan hadiah, dari Rp15.000 sampai Bucket Jumbo Rp300.000. Warna bunga dan wrapping bisa diminta.',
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
      'Bouquet skripsi custom, harga sudah termasuk jasa dan buketnya. Pilih jumlah tangkai dari 15 sampai 100.',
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
      flower_types: FLOWERS,
      wrapping_colors: WRAP,
      allow_greeting_card: true,
    },
    stock_availability: 100,
  });

  add({
    category_id: cat['buket-bunga-boneka'],
    name: 'Buket Bunga Boneka (Flower With Doll)',
    description:
      'Buket bunga dengan boneka untuk wisuda dan hadiah. Warna bunga dan cellophane bisa diminta.',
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
      'Bunga satuan dan cone box yang hemat. Warna bebas diminta.',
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
      'Souvenir wisuda dan hadiah dalam tabung transparan.',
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
      'Jasa rangkai buket uang custom. Nominal uang tunai dipilih terpisah di bawah dan ditambahkan ke total.',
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
      'Aneka buket snack dan hampers, warna dan isian bisa diminta. Bucket rokok belum termasuk rokoknya.',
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
      'Papan bunga ucapan selamat dan sukses. Warna bunga dan susunan kalimat bisa diminta.',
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
      'Papan bunga kayu rustic bulat dengan bunga artificial. Warna bunga dan tulisan bisa diminta.',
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
      'Papan ucapan kaca modern, tersedia model standing dan gantung. Warna bunga dan tulisan bisa diminta.',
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
      'Paket backdrop untuk ulang tahun, tunangan, dan perpisahan. Tema warna dan tulisan bisa diminta.',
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
      'Frame 3D ukuran 10R lengkap dengan lampu LED dan bunga edelweis. Desain dan bacaan bisa diminta.',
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
      'Medali resin, plakat kaca, dan jam custom untuk wisuda dan kenang-kenangan. Desain bisa diminta.',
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
      'Selempang kalung lapis puring dengan bordir nama dan gelar. Warna kain dan benang bisa dipilih.',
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
    'Sewa toga UIN Suska jenjang S1 lengkap. Syarat pengambilan berlaku, toga wajib kembali tepat waktu dan bersih.',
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
    'Sewa papan ucapan dan papan akrilik standing. Warna bunga dan tulisan bebas diminta.',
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
    'Cermin standing berhias bunga untuk foto wisuda dan acara spesial. Warna bunga dan tulisan bisa diminta.',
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
