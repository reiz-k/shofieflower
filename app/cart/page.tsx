'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  CalendarDays,
  Sparkles,
  Loader2,
  ArrowLeft,
} from 'lucide-react';

interface CartItemData {
  cart_item_id: number;
  product_id: number;
  variant_id: number | null;
  qty: number;
  custom_note: string | null;
  reference_image: string | null;
  extra_cost: number;
  rental_start: string | null;
  rental_end: string | null;
  rentalDays: number;
  unitTotal: number;
  subtotal: number;
  product: {
    name: string;
    product_type: 'READY_STOCK' | 'PRE_ORDER' | 'RENTAL';
    base_price: number;
    image_url: string | null;
    stock: number;
    category_name: string;
  };
  variant: {
    size_label: string;
    additional_price: number;
    stock: number;
  } | null;
}

export default function CartPage() {
  const [items, setItems] = useState<CartItemData[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart');
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setTotalAmount(data.totalAmount || 0);
      }
    } catch (error) {
      console.error('Gagal mengambil keranjang:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const handleUpdateQty = async (itemId: number, newQty: number) => {
    if (newQty < 1) return;
    setUpdatingId(itemId);
    try {
      const res = await fetch(`/api/cart/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ qty: newQty }),
      });
      if (res.ok) {
        await fetchCart();
      } else {
        const err = await res.json();
        alert(err.error || 'Gagal memperbarui jumlah.');
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    setUpdatingId(itemId);
    try {
      const res = await fetch(`/api/cart/${itemId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await fetchCart();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  const formatDate = (isoDate: string) =>
    new Date(isoDate).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E463A]">
      {/* Header Sederhana */}
      <header className="border-b border-[#1E463A]/10 bg-white/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1E463A] hover:text-[#D96B8A]"
          >
            <ArrowLeft className="w-4 h-4" />
            Lanjut Belanja
          </Link>
          <span className="font-serif text-xl font-bold text-[#1E463A]">
            Keranjang ShofieFlower
          </span>
          <div className="w-24" />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-[#1E463A]/70">
            <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A] mb-3" />
            <p className="text-sm">Memuat keranjang belanja Anda...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#1E463A]/10 p-12 text-center max-w-lg mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-[#D96B8A]/10 text-[#D96B8A] flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-[#1E463A]">
              Keranjang Masih Kosong
            </h1>
            <p className="text-sm text-[#1E463A]/70 mt-2 mb-6">
              Pilih buket bunga segar, kustomisasi hiasan uang, atau reservasi set toga & jas
              wisuda Anda sekarang.
            </p>
            <Link
              href="/#katalog"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1E463A] text-white text-sm font-semibold hover:bg-[#16352c] transition-colors"
            >
              Jelajahi Katalog Produk
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Daftar Item Keranjang */}
            <div className="lg:col-span-8 space-y-4">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1E463A] mb-2">
                Ringkasan Keranjang ({items.length} Item)
              </h1>

              {items.map((item) => (
                <div
                  key={item.cart_item_id}
                  className="bg-white rounded-2xl border border-[#1E463A]/12 p-5 shadow-sm flex flex-col sm:flex-row gap-5"
                >
                  {/* Thumbnail Produk */}
                  <div className="w-full sm:w-28 h-28 rounded-xl overflow-hidden bg-[#1E463A]/5 shrink-0">
                    {item.product.image_url ? (
                      <img
                        src={item.product.image_url}
                        alt={item.product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#D96B8A]">
                        <Sparkles className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  {/* Detail & Rincian Custom */}
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D96B8A]">
                          {item.product.category_name}
                        </span>
                        <Link
                          href={`/products/${item.product_id}`}
                          className="block font-serif text-lg font-bold text-[#1E463A] hover:text-[#D96B8A]"
                        >
                          {item.product.name}
                        </Link>
                      </div>

                      <button
                        type="button"
                        disabled={updatingId === item.cart_item_id}
                        onClick={() => handleDeleteItem(item.cart_item_id)}
                        className="p-2 text-[#1E463A]/50 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                        title="Hapus item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Badge Varian & Jadwal Sewa */}
                    {item.product.product_type === 'RENTAL' && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {item.variant && (
                          <span className="px-2.5 py-1 rounded-lg bg-[#1E463A]/8 text-[#1E463A] font-semibold">
                            Ukuran: {item.variant.size_label}
                          </span>
                        )}
                        {item.rental_start && item.rental_end && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#D96B8A]/12 text-[#D96B8A] font-medium">
                            <CalendarDays className="w-3.5 h-3.5" />
                            {formatDate(item.rental_start)} – {formatDate(item.rental_end)} (
                            {item.rentalDays} hari)
                          </span>
                        )}
                      </div>
                    )}

                    {/* Rincian Biaya Tambahan (Extra Cost) */}
                    {item.extra_cost > 0 && (
                      <div className="text-xs font-medium text-[#D96B8A]">
                        Biaya Tambahan (Hiasan Uang & Jasa Rangkai): +{formatRupiah(item.extra_cost)}
                      </div>
                    )}

                    {/* Rincian Custom Note */}
                    {item.custom_note && (
                      <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#1E463A]/10 text-xs text-[#1E463A]/85 leading-relaxed">
                        {item.custom_note}
                      </div>
                    )}

                    {item.reference_image && (
                      <div className="flex items-center gap-3 text-xs text-[#1E463A]/85">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={item.reference_image} alt="Foto referensi" className="w-14 h-14 rounded-lg object-cover border border-[#E6E2DC]" />
                        <span>Foto referensi terlampir</span>
                      </div>
                    )}

                    {/* Kontrol Qty & Subtotal */}
                    <div className="pt-3 flex items-center justify-between border-t border-[#1E463A]/10">
                      <div className="flex items-center gap-2 bg-[#FAF8F5] border border-[#1E463A]/15 rounded-xl px-2 py-1">
                        <button
                          type="button"
                          disabled={updatingId === item.cart_item_id || item.qty <= 1}
                          onClick={() => handleUpdateQty(item.cart_item_id, item.qty - 1)}
                          className="p-1 text-[#1E463A] disabled:opacity-40"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-sm font-bold w-6 text-center">{item.qty}</span>
                        <button
                          type="button"
                          disabled={updatingId === item.cart_item_id}
                          onClick={() => handleUpdateQty(item.cart_item_id, item.qty + 1)}
                          className="p-1 text-[#1E463A]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-[#1E463A]/60 block">
                          {formatRupiah(item.unitTotal)} / item
                        </span>
                        <span className="text-base font-bold text-[#1E463A]">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Ringkasan Pembayaran (Sidebar) */}
            <div className="lg:col-span-4 bg-[#1E463A] text-white rounded-3xl p-6 shadow-md space-y-5 sticky top-24">
              <h2 className="font-serif text-xl font-bold">Ringkasan Belanja</h2>

              <div className="space-y-2.5 text-sm border-y border-white/15 py-4">
                <div className="flex justify-between text-white/80">
                  <span>Total Item</span>
                  <span>{items.reduce((sum, i) => sum + i.qty, 0)} unit</span>
                </div>
                <div className="flex justify-between text-white/80">
                  <span>Subtotal Produk & Custom</span>
                  <span>{formatRupiah(totalAmount)}</span>
                </div>
                <div className="flex justify-between text-white/70 text-xs">
                  <span>Ongkos Kirim Pekanbaru</span>
                  <span>Dihitung saat Checkout</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-white/80">Total Sementara</span>
                <span className="text-2xl font-bold">{formatRupiah(totalAmount)}</span>
              </div>

              <Link
                href="/checkout"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#D96B8A] hover:bg-[#c85a79] text-white font-semibold text-sm transition-colors shadow-sm"
              >
                Lanjut ke Checkout & Pengiriman
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}