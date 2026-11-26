'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Search, Sparkles, CalendarCheck, Package } from 'lucide-react';

export interface ProductCardItem {
  product_id: number;
  name: string;
  description: string;
  price: number;
  image: string;
  product_type: 'READY_STOCK' | 'PRE_ORDER' | 'RENTAL';
  is_customizable: boolean;
  stock_availability: number;
  category: {
    category_id: number;
    name: string;
    slug: string;
  };
}

interface CatalogSectionProps {
  products: ProductCardItem[];
  categories: { category_id: number; name: string; slug: string }[];
}

export default function CatalogSection({ products, categories }: CatalogSectionProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      const matchesCategory =
        selectedSlug === 'all' || item.category.slug === selectedSlug;
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedSlug, searchQuery]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <section id="katalog" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-[#D96B8A]">
            Koleksi Pilihan
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1E463A]">
            Katalog Buket, Papan & Sewa Wisuda
          </h2>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#7D8C87] absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari buket uang, toga, jas..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#E6E2DC] text-sm focus:outline-none focus:border-[#1E463A]"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
        <button
          onClick={() => setSelectedSlug('all')}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
            selectedSlug === 'all'
              ? 'bg-[#1E463A] text-white shadow-sm'
              : 'bg-white text-[#4A5954] border border-[#E6E2DC] hover:border-[#1E463A]'
          }`}
        >
          Semua Produk ({products.length})
        </button>

        {categories.map((cat) => (
          <button
            key={cat.category_id}
            onClick={() => setSelectedSlug(cat.slug)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
              selectedSlug === cat.slug
                ? 'bg-[#1E463A] text-white shadow-sm'
                : 'bg-white text-[#4A5954] border border-[#E6E2DC] hover:border-[#1E463A]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E6E2DC] p-12 text-center space-y-3">
          <p className="font-serif text-xl text-[#1E463A]">
            Produk tidak ditemukan
          </p>
          <p className="text-sm text-[#6B7A75]">
            Coba gunakan kata kunci lain atau pilih kategori &quot;Semua Produk&quot;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => (
            <Link
              key={product.product_id}
              href={`/products/${product.product_id}`}
              className="group bg-white rounded-2xl border border-[#E6E2DC] overflow-hidden hover:shadow-md hover:border-[#D96B8A]/50 transition-all flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-[#E8F0EC] overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  {product.product_type === 'RENTAL' ? (
                    <span className="px-3 py-1 rounded-full bg-[#1E463A] text-white text-xs font-medium flex items-center gap-1">
                      <CalendarCheck className="w-3.5 h-3.5 text-[#FCEEF2]" /> Sewa Jadwal
                    </span>
                  ) : (
                    <span className="px-3 py-1 rounded-full bg-white/95 text-[#1E463A] text-xs font-semibold flex items-center gap-1 shadow-xs">
                      <Package className="w-3.5 h-3.5 text-[#D96B8A]" />{' '}
                      {product.product_type === 'READY_STOCK' ? 'Ready Stock' : 'Pre-Order'}
                    </span>
                  )}

                  {product.is_customizable && (
                    <span className="px-3 py-1 rounded-full bg-[#FCEEF2] text-[#B04161] text-xs font-semibold flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Bisa Custom
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#7D8C87]">
                    {product.category.name}
                  </p>
                  <h3 className="font-serif text-xl font-semibold text-[#1E463A] group-hover:text-[#D96B8A] transition line-clamp-2">
                    {product.name}
                  </h3>
                  <p className="text-sm text-[#5C6B66] line-clamp-2 leading-relaxed">
                    {product.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#F0ECE6] flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-[#7D8C87] block">
                      {product.product_type === 'RENTAL' ? 'Tarif Sewa' : 'Mulai dari'}
                    </span>
                    <span className="text-lg font-bold text-[#1E463A]">
                      {formatRupiah(product.price)}
                    </span>
                  </div>

                  <span className="px-4 py-2 rounded-xl bg-[#FAF8F5] group-hover:bg-[#D96B8A] text-[#1E463A] group-hover:text-white text-xs font-semibold transition">
                    Pilih Detail
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}