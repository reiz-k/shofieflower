import { slugify } from '@/lib/slugify';

/**
 * Deskripsi singkat tiap jenis/opsi agar pelanggan mudah membedakan dan tahu keunggulannya.
 * Kunci = slug dari label opsi (huruf kecil, spasi jadi "-"). Admin juga bisa mengisi properti
 * `description` langsung pada opsi di custom_rules; isian admin diprioritaskan.
 */
export const OPTION_INFO: Record<string, string> = {
  // Koleksi buket bunga & artificial
  'round-bouquet-kriwil-small': 'Buket bulat mungil, harga paling bersahabat untuk kado simpel.',
  'bouquet-3-tangkai': 'Tiga tangkai mawar, ringan dibawa dan pas untuk ucapan singkat.',
  'bouquet-3-tangkai-set-b': 'Tiga tangkai dengan wrapping berlapis, tampil lebih rapi dari set standar.',
  'round-bucket-b': 'Bunga dalam bucket kecil, berdiri sendiri dan mudah dipajang di meja.',
  'butterfly-flower-1': 'Dihiasi kupu-kupu di atas bunga, kesan manis dan ceria.',
  'round-bucket-sedang': 'Bucket ukuran sedang dengan bunga lebih penuh, cocok untuk hadiah wisuda.',
  'flower-in-mug': 'Bunga dalam mug, jadi kado sekaligus bisa dipakai sesudahnya.',
  'round-bouquet-kriwil-medium': 'Bulat dengan pinggiran kriwil, bunga lebih banyak dari ukuran small.',
  'sun-flower-boll': 'Bunga matahari mini yang cerah, menyimbolkan semangat dan harapan.',
  'handheld-flower-box-2': 'Tas jinjing berisi bunga, praktis dibawa tanpa perlu dipegang erat.',
  'handheld-flower-box': 'Tas jinjing motif kupu-kupu dengan campuran bunga warna-warni.',
  'buket-thumbelina-sedang': 'Buket gaya thumbelina dengan boneka mungil di tengah bunga.',
  'bouquet-teletabis': 'Dominan biru dengan boneka kecil, tampil lembut dan menggemaskan.',
  'sun-flower-ii': 'Bunga matahari dengan wrapping kuning, tampil hangat dan mencolok.',
  'round-bouquet-1-layer': 'Satu lapis wrapping hitam dengan bunga putih dan krem, kesan elegan.',
  'butterfly-bouquet-tumblr-rainbow': 'Kupu-kupu bening dengan warna gradasi, cocok untuk foto wisuda.',
  'req-rose-with-snow': 'Mawar merah dengan taburan "snow", tegas dan romantis.',
  'bouquet-artificial-mix-cello-hologram': 'Mawar biru dengan kertas hologram, berkilau dan tahan lama.',
  'round-bouquet-bowl': 'Bunga lily dan mawar di wadah bulat, tampil mewah dan penuh.',
  'bouquet-satin-custom': 'Mawar satin berwarna pink lembut, warna dan jumlah bisa diminta.',
  'round-bouquet-satin': 'Bunga satin dalam susunan bulat, rapi dan tidak layu.',
  'black-series-tille': 'Mawar putih dengan wrapping hitam dan tille, kontras dan elegan.',
  'black-theme-bouquet': 'Mawar pink dengan wrapping hitam, tampil berkelas.',
  'bouquet-pipe-cleaner': 'Bunga dari bulu kawat, lembut dan awet.',
  'round-bouquet-mix-flower': 'Campuran bunga warna-warni dalam satu buket bulat.',
  'round-bouquet-fan': 'Daun lebar berbentuk kipas, bunga ditonjolkan di tengah.',
  'bouquet-thumbelina-simple': 'Versi sederhana thumbelina, bunga biru dengan pita.',
  'sun-flower-jute-jumbo': 'Bunga matahari jumbo dengan pembungkus goni, kesan hangat dan alami.',
  'kicau-mania-flower': 'Mawar merah muda dalam wrapping putih dan pita besar.',
  'bouquet-mix-hologram': 'Mawar merah dan lily dengan plastik hologram, mencolok.',
  'round-bouquet-artificial': 'Bunga artificial oranye yang tampak segar dan tahan lama.',
  'lunaria-annua-flower': 'Mawar pink dengan kelopak bergelombang besar, tampil penuh dan mewah.',
  'bouquet-jumbo-2-sides': 'Buket jumbo dengan dua sisi yang bagus dipandang.',
  'round-bouquet-jute-korean': 'Gaya korean dengan wrapping goni dan bunga campuran.',
  'round-bouquet-satin-kriwil-jumbo': 'Kriwil ukuran jumbo dengan satin, tampil paling megah di seri ini.',

  // Buket bunga dengan boneka
  'barbie-flower': 'Mawar pink penuh dalam wrapping bergelombang, manis dan feminin.',
  'bucket-jumbo-custom': 'Bucket jumbo yang isi dan warnanya bisa diminta.',
  'bouquet-ball-with-doll': 'Boneka di antara bunga dan ornamen bulat, hadiah yang lucu.',
  'trophy-doll': 'Boneka wisuda berbentuk piala, cocok untuk kenang-kenangan.',
  'flower-with-doll': 'Bunga biru dan boneka beruang, lembut dan imut.',
  'rose-flower-white-doll': 'Mawar putih dengan boneka, kesan bersih dan manis.',
  'balon-pvc-custom-boneka': 'Balon bening dengan tulisan dan boneka di dalamnya, bisa dipersonalisasi.',
  'balon-pvc-elegan-jumbo': 'Balon besar bergaya elegan, cantik untuk dekorasi dan foto.',
  'rose-flower-x-doll-jumbo': 'Mawar merah dengan boneka, ukuran jumbo.',

  // Bunga satuan
  'single-flower': 'Satu tangkai mawar merah, paling simpel dan terjangkau.',
  'jedai-flower': 'Mawar dalam tabung kaca, cantik dan awet disimpan.',
  'single-flower-in-plate': 'Bunga satuan di atas piring, siap dipajang.',
  'single-flower-in-box': 'Bunga satuan dalam kotak kerucut berwarna, mudah dibawa.',
  'flower-in-box-mika': 'Bunga dalam kotak mika bening, terlihat jelas dari luar.',

  // Tabung
  'edelweis-tabung': 'Edelweis dalam tabung transparan, bermakna keabadian.',
  'boneka-tabung-imut': 'Boneka wisuda mungil dalam tabung, cocok untuk souvenir.',

  // Buket uang
  'money-bouquet-10-lembar-simple': 'Sepuluh lembar uang dengan bunga, simpel dan hemat.',
  'money-garland': 'Untaian uang berbentuk garland, tampil unik dan mudah dikenakan.',
  'fan-shaped-money-bouquet': 'Uang disusun melebar seperti kipas, terlihat banyak dan mewah.',
  'money-bouquet-jute': 'Uang dengan pembungkus goni, kesan hangat dan natural.',
  'money-bouquet-bulat': 'Uang dilipat melingkar membentuk bunga, rapi dan unik.',
  'round-bouquet-with-money': 'Buket bulat berisi bunga dan uang di sela-selanya.',
  'money-bouquet-20-lembar': 'Dua puluh lembar uang di tengah bunga, nominal lebih besar.',
  'round-bouquet-satin-money': 'Satin biru dengan uang tersusun, tampil elegan.',
  'money-bouquet-in-box': 'Buket uang dalam kotak, aman dibawa dan siap diberikan.',
  'money-bouquet-50-lembar-jumbo': 'Lima puluh lembar uang, buket paling besar dan berkesan.',
  'money-bouquet-jumbo-mix-artificial': 'Uang jumbo dengan bunga artificial campur, penuh dan meriah.',

  // Snack & hampers
  'snack-candy-small': 'Snack berbentuk permen yang dibungkus, kecil dan lucu.',
  'snack-wafer': 'Snack wafer yang dirangkai rapi, praktis dimakan bersama.',
  'hampers-jilbab-1': 'Hampers jilbab dalam kotak, cocok untuk hadiah wisudawati.',
  'snack-box': 'Snack beraneka rasa dalam kotak berbentuk hati.',
  'snack-fan': 'Snack disusun seperti kipas berwarna pastel.',
  'hampers-jilbab-3': 'Paket hampers jilbab dengan aksesori, isi lebih lengkap.',
  'snack-parcel-in-bag': 'Snack dalam tas bening, praktis dibawa dan dibagikan.',
  'snack-love-momo': 'Snack stik dirangkai berbentuk hati, manis dan romantis.',
  'snack-box-jumbo': 'Kotak snack ukuran jumbo, cocok untuk berbagi ke banyak orang.',
  'hampers-jilbab': 'Hampers jilbab dengan kotak kaca, tampil rapi.',
  'snack-beng2': 'Snack cokelat disusun menyerupai buket dengan wrapping ungu.',
  'snack-love-jumbo': 'Snack berbentuk hati ukuran jumbo, isi paling banyak.',
  'bucket-rokok-belum-termasuk-rokok': 'Bucket untuk menyusun rokok. Rokok dibeli terpisah.',
  'snack-custom': 'Snack dengan wrapping hitam, isinya bisa diatur sesuai selera.',

  // Medali, plakat, jam
  'medali-custom-resin': 'Medali dengan resin dan desain sendiri, cocok untuk penghargaan.',
  'plakat-kaca-request': 'Plakat kaca dengan tulisan sesuai permintaan.',
  'request-jam-custom': 'Jam dinding dengan desain dan logo sesuai permintaan.',
  'plakat-kaca-custom-box': 'Plakat kaca lengkap dengan kotak, siap diberikan.',

  // Papan
  'papan-besar-silver-merah': 'Papan bunga besar berwarna silver dan merah, tampil klasik.',
  'papan-bunga-besar-custom': 'Papan besar dengan warna bunga dan tema sesuai permintaan.',
  'papan-bunga-2-gandeng': 'Dua papan bersisian, terlihat megah di depan gedung acara.',
  'papan-kaca-standing': 'Papan kaca berdiri, modern dan mudah dipasang.',
  'papan-kaca-gantung': 'Papan kaca yang digantung, hemat tempat.',
};

/** Rentang tangkai pada Bouquet Skripsi: deskripsi dibuat otomatis dari jumlahnya. */
function tangkaiInfo(slug: string): string | undefined {
  const m = slug.match(/^(\d+)-tangkai$/);
  if (!m) return undefined;
  const n = Number(m[1]);
  if (n <= 20) return 'Ukuran kecil, cukup untuk satu orang dan mudah dibawa.';
  if (n <= 40) return 'Ukuran sedang, tampil penuh namun masih ringan dipeluk.';
  if (n <= 60) return 'Ukuran besar, jadi pusat perhatian saat foto bersama.';
  return 'Ukuran sangat besar, kesan paling berkesan untuk momen skripsi.';
}

export function optionInfo(opt: { label: string; description?: string }): string | undefined {
  if (opt.description) return opt.description;
  const slug = slugify(opt.label);
  return OPTION_INFO[slug] ?? tangkaiInfo(slug);
}

/** Keterangan warna: pelanggan melihat kesan dan kecocokan tiap warna. */
export const COLOR_INFO: Record<string, string> = {
  'dusty pink': 'Pink lembut yang kalem, manis dan cocok untuk wisudawati.',
  'sage green': 'Hijau keabuan yang menenangkan, tampil natural dan modern.',
  'cream gold': 'Krem dengan sentuhan emas, kesan hangat dan mewah.',
  'hitam elegan': 'Hitam pekat yang tegas, tampil berkelas dan cocok untuk semua gender.',
  'biru navy': 'Biru tua yang rapi dan berwibawa, cocok untuk toga gelap.',
  putih: 'Putih bersih yang netral, serasi dengan bunga warna apa pun.',
  biru: 'Biru cerah yang segar dan menenangkan.',
  pink: 'Pink ceria yang manis dan hangat.',
  'hijau sage': 'Hijau lembut keabuan, tampil natural dan tenang.',
  hijau: 'Hijau segar yang alami.',
  merah: 'Merah mencolok yang berani dan penuh semangat.',
  hitam: 'Hitam tegas yang berkelas.',
  emas: 'Emas berkilau yang mewah.',
  silver: 'Silver mengilap yang modern.',
};

export function colorInfo(name: string): string | undefined {
  return COLOR_INFO[name.trim().toLowerCase()];
}

/** Jenis bunga yang dapat dipilih pelanggan, lengkap dengan keunggulannya. */
export interface FlowerType {
  label: string;
  description: string;
}

export const FLOWER_TYPES: FlowerType[] = [
  { label: 'Mawar', description: 'Klasik dan romantis, pilihan paling aman untuk hadiah apa pun.' },
  { label: 'Tulip', description: 'Kelopak ramping dan anggun, tampil segar dan modern.' },
  { label: 'Bunga Matahari', description: 'Kuning cerah yang ceria, melambangkan semangat dan harapan.' },
  { label: 'Carnation', description: 'Kelopak bergelombang yang penuh, melambangkan rasa terima kasih.' },
  { label: 'Lily', description: 'Besar dan harum, memberi kesan mewah dan berkelas.' },
  { label: 'Edelweis', description: 'Bunga abadi yang tidak layu, bermakna cinta dan kenangan yang awet.' },
];
