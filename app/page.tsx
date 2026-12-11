import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import FallbackImage from '@/components/FallbackImage';
import WhatsAppFloat from '@/components/WhatsAppFloat';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CatalogSection from '@/components/CatalogSection';
import { Sparkles, CalendarCheck, Truck, ArrowDownRight } from 'lucide-react';


export default async function HomePage() {
  const session = await getSession();

  // Hitung item keranjang jika user login
  let cartCount = 0;
  if (session) {
    const cart = await prisma.cart.findUnique({
      where: { user_id: session.user_id },
      include: { items: true },
    });
    cartCount = cart?.items.reduce((acc, item) => acc + item.qty, 0) || 0;
  }

  const [categories, rawProducts] = await Promise.all([
    prisma.category.findMany({ orderBy: { category_id: 'asc' } }),
    prisma.product.findMany({
      include: { category: true },
      orderBy: { product_id: 'asc' },
    }),
  ]);

  // Konversi tipe Decimal Prisma ke number agar aman dikirim ke Client Component
  const products = rawProducts.map((p) => ({
    product_id: p.product_id,
    name: p.name,
    description: p.description,
    price: Number(p.price),
    image: p.image,
    product_type: p.product_type,
    is_customizable: p.is_customizable,
    stock_availability: p.stock_availability,
    category: p.category,
  }));

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={session} cartCount={cartCount} />

      <main className="flex-1">
        {/* Hero Section (Botanical Editorial Split) */}
        <section className="relative overflow-hidden border-b border-[#E6E2DC] bg-gradient-to-b from-[#FAF8F5] to-[#F3EFEA]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FCEEF2] border border-[#D96B8A]/25 text-[#B04161] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Katalog Resmi & Reservasi Wisuda • Kawasan UIN Suska Riau
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#1E463A] leading-[1.12]">
                Sempurnakan Hari Spesial dengan Rangkaian{' '}
                <span className="italic text-[#D96B8A]">Bunga & Kenangan.</span>
              </h1>

              <p className="text-base sm:text-lg text-[#4F5E59] max-w-2xl leading-relaxed">
                Pesan buket bunga segar, kustomisasi buket uang dengan kalkulasi
                otomatis, hingga sewa set toga dan jas wisuda dengan jaminan
                ketersediaan tanggal tanpa bentrok.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#katalog"
                  className="px-7 py-3.5 rounded-xl bg-[#1E463A] hover:bg-[#15332A] text-white font-semibold text-sm flex items-center gap-2 transition shadow-sm"
                >
                  Jelajahi Katalog <ArrowDownRight className="w-4 h-4" />
                </a>
                <Link
                  href="/register"
                  className="px-7 py-3.5 rounded-xl bg-white hover:bg-[#FCEEF2] text-[#1E463A] border border-[#E6E2DC] font-semibold text-sm transition"
                >
                  Buat Akun Pemesan
                </Link>
              </div>
            </div>

            {/* Kartu Sorotan Kanan */}
            <div className="lg:col-span-5">
              <div className="bg-white p-6 rounded-3xl border border-[#E6E2DC] shadow-sm space-y-5 relative">
                <div className="aspect-[4/3] rounded-2xl bg-[#E8F0EC] overflow-hidden relative">
                  <FallbackImage
                    src="/Foto-toko.jpg"
                    alt="Tampak depan toko ShofieFlower di samping Portal UIN Suska"
                    className="w-full h-full object-cover object-[50%_58%]"
                    loading="eager"
                  />
                  <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-xs p-3.5 rounded-xl border border-[#E6E2DC] flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#1E463A]">
                        Shofie Flower&apos;s &amp; Accessories
                      </p>
                      <p className="text-[11px] text-[#6B7A75]">
                        Samping Portal UIN Suska, Buluh Cina
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#FCEEF2] text-[#B04161] text-xs font-bold">
                      QRIS Instan
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section Keunggulan Layanan */}
        <section id="keunggulan" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-[#E6E2DC] flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#E8F0EC] text-[#1E463A] flex items-center justify-center shrink-0">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-semibold text-[#1E463A]">
                  Sewa Anti-Bentrok & Steril
                </h3>
                <p className="text-sm text-[#5C6B66] leading-relaxed">
                  Sistem mengunci jadwal sewa toga & jas per ukuran beserta jeda 1 hari
                  laundry otomatis.
                </p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E6E2DC] flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#FCEEF2] text-[#D96B8A] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-semibold text-[#1E463A]">
                  Custom Hiasan Uang Otomatis
                </h3>
                <p className="text-sm text-[#5C6B66] leading-relaxed">
                  Pilih pecahan uang, jumlah lembar, dan warna wrapping dengan rincian
                  tagihan transparan.
                </p>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#E6E2DC] flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#E8F0EC] text-[#1E463A] flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-lg font-semibold text-[#1E463A]">
                  Ongkir Jarak Real-Time Pekanbaru
                </h3>
                <p className="text-sm text-[#5C6B66] leading-relaxed">
                  Tarif pengantaran dihitung otomatis per kilometer dari lokasi studio
                  dekat UIN Suska Riau.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Grid Katalog */}
        <CatalogSection products={products} categories={categories} />
      </main>

      <Footer />
      <WhatsAppFloat />
    </div>
  );
}