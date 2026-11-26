'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Sparkles,
  Minus,
  Plus,
  Loader2,
  ShieldCheck,
} from 'lucide-react';

interface ProductVariant {
  variant_id: number;
  size_label: string;
  additional_price: number;
  stock: number;
}

interface ProductData {
  product_id: number;
  name: string;
  description: string | null;
  product_type: 'READY_STOCK' | 'PRE_ORDER' | 'RENTAL';
  base_price: number;
  stock: number;
  is_customizable: boolean;
  image_url: string | null;
  category: { name: string };
  variants: ProductVariant[];
}

const DENOMINATIONS = [
  { label: 'Rp 5.000', value: 5000 },
  { label: 'Rp 10.000', value: 10000 },
  { label: 'Rp 20.000', value: 20000 },
  { label: 'Rp 50.000', value: 50000 },
  { label: 'Rp 100.000', value: 100000 },
];

const WRAPPING_COLORS = [
  'Emerald Green & Gold',
  'Dusty Pink & Cream',
  'Black Matte & Silver',
  'Pastel Lilac & White',
  'Burgundy & Rose Gold',
];

const CRAFTING_FEE = 50000; // Jasa rangkai hiasan uang otomatis Rp50.000

export default function ProductDetailClient({
  product,
  isLoggedIn,
}: {
  product: ProductData;
  isLoggedIn: boolean;
}) {
  const router = useRouter();

  // State umum
  const [qty, setQty] = useState(1);
  const [customNote, setCustomNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // State Custom Hiasan Uang (READY_STOCK / PRE_ORDER dengan is_customizable = true)
  const [addMoney, setAddMoney] = useState(false);
  const [denomination, setDenomination] = useState<number>(50000);
  const [sheetCount, setSheetCount] = useState<number>(10);
  const [wrappingColor, setWrappingColor] = useState<string>(WRAPPING_COLORS[0]);

  // State Sewa (RENTAL)
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    product.variants.length > 0 ? product.variants[0].variant_id : null
  );
  const [rentalStart, setRentalStart] = useState('');
  const [rentalEnd, setRentalEnd] = useState('');
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availability, setAvailability] = useState<{
    available: boolean;
    availableStock: number;
    rentalDays: number;
    error?: string;
  } | null>(null);

  const selectedVariant =
    product.variants.find((v) => v.variant_id === selectedVariantId) || null;

  // Hitung Biaya Tambahan (extra_cost) secara real-time
  const moneyNominalTotal = addMoney ? denomination * Math.max(1, sheetCount) : 0;
  const serviceFeeTotal = addMoney ? CRAFTING_FEE : 0;
  const extraCost = moneyNominalTotal + serviceFeeTotal;

  // Hitung durasi sewa & harga satuan
  const rentalDays = availability?.rentalDays || 1;
  const variantAdditionalPrice = selectedVariant ? selectedVariant.additional_price : 0;

  const unitPrice =
    product.product_type === 'RENTAL'
      ? (product.base_price + variantAdditionalPrice) * rentalDays
      : product.base_price + extraCost;

  const subtotal = unitPrice * qty;

  // Cek ketersediaan jadwal sewa otomatis saat tanggal atau varian berubah
  useEffect(() => {
    if (product.product_type !== 'RENTAL') return;
    if (!rentalStart || !rentalEnd) {
      setAvailability(null);
      return;
    }

    const controller = new AbortController();
    const checkSchedule = async () => {
      setCheckingAvail(true);
      try {
        const params = new URLSearchParams({
          start: rentalStart,
          end: rentalEnd,
          ...(selectedVariantId ? { variantId: String(selectedVariantId) } : {}),
        });
        const res = await fetch(
          `/api/products/${product.product_id}/availability?${params.toString()}`,
          { signal: controller.signal }
        );
        const data = await res.json();
        if (!res.ok) {
          setAvailability({
            available: false,
            availableStock: 0,
            rentalDays: 1,
            error: data.error || 'Jadwal tidak tersedia.',
          });
        } else {
          setAvailability(data);
          if (qty > data.availableStock && data.availableStock > 0) {
            setQty(data.availableStock);
          }
        }
      } catch (err: unknown) {
        if ((err as Error).name !== 'AbortError') {
          setAvailability({
            available: false,
            availableStock: 0,
            rentalDays: 1,
            error: 'Gagal memeriksa jadwal.',
          });
        }
      } finally {
        setCheckingAvail(false);
      }
    };

    checkSchedule();
    return () => controller.abort();
  }, [product.product_id, product.product_type, rentalStart, rentalEnd, selectedVariantId, qty]);

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  const isRentalDisabled =
    product.product_type === 'RENTAL' &&
    (!rentalStart || !rentalEnd || checkingAvail || !availability?.available);

  const handleAddToCart = async () => {
    if (!isLoggedIn) {
      router.push(`/login?redirect=/products/${product.product_id}`);
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    // Susun rincian custom_note yang jelas untuk Admin & Invoice
    const noteParts: string[] = [];
    if (product.is_customizable && product.product_type !== 'RENTAL') {
      noteParts.push(`Wrapping: ${wrappingColor}`);
      if (addMoney) {
        noteParts.push(
          `Hiasan Uang: ${sheetCount} lembar x ${formatRupiah(denomination)} (${formatRupiah(
            moneyNominalTotal
          )}) + Jasa Rangkai ${formatRupiah(CRAFTING_FEE)}`
        );
      }
    }
    if (customNote.trim()) {
      noteParts.push(`Catatan/Ucapan: "${customNote.trim()}"`);
    }

    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: product.product_id,
          variant_id: selectedVariantId,
          qty,
          custom_note: noteParts.length > 0 ? noteParts.join(' | ') : null,
          extra_cost: extraCost,
          rental_start: product.product_type === 'RENTAL' ? rentalStart : null,
          rental_end: product.product_type === 'RENTAL' ? rentalEnd : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Gagal menambahkan ke keranjang.' });
      } else {
        setFeedback({
          type: 'success',
          text: 'Produk berhasil ditambahkan ke keranjang belanja!',
        });
        router.refresh();
      }
    } catch {
      setFeedback({ type: 'error', text: 'Terjadi kesalahan koneksi.' });
    } finally {
      setSubmitting(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        href="/#katalog"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#1E463A]/80 hover:text-[#D96B8A] mb-8 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Katalog Produk
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Kolom Kiri: Gambar Produk */}
        <div className="lg:col-span-5">
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-[#1E463A]/5 border border-[#1E463A]/10 shadow-sm">
            {product.image_url ? (
              <img
                src={product.image_url}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#1E463A]/40 p-8 text-center">
                <Sparkles className="w-12 h-12 mb-3 text-[#D96B8A]" />
                <p className="font-serif text-lg font-medium">{product.name}</p>
              </div>
            )}

            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
              <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#1E463A] text-white shadow-sm">
                {product.category.name}
              </span>
              <span className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#FAF8F5]/95 text-[#1E463A] border border-[#1E463A]/15">
                {product.product_type === 'RENTAL'
                  ? 'Layanan Sewa'
                  : product.product_type === 'PRE_ORDER'
                  ? 'Pre-Order Custom'
                  : 'Ready Stock'}
              </span>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Konfigurasi & Kalkulator Harga */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1E463A] leading-tight">
              {product.name}
            </h1>
            <p className="mt-3 text-2xl font-bold text-[#D96B8A]">
              {formatRupiah(product.base_price)}
              {product.product_type === 'RENTAL' && (
                <span className="text-sm font-normal text-[#1E463A]/70"> / hari</span>
              )}
            </p>
            {product.description && (
              <p className="mt-4 text-[#1E463A]/80 leading-relaxed text-sm sm:text-base">
                {product.description}
              </p>
            )}
          </div>

          <hr className="border-[#1E463A]/10" />

          {/* LOGIKA 1: CUSTOM HIASAN UANG & WRAPPING (READY_STOCK / PRE_ORDER + is_customizable) */}
          {product.is_customizable && product.product_type !== 'RENTAL' && (
            <div className="space-y-5 bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Banknote className="w-5 h-5 text-[#D96B8A]" />
                  <h2 className="font-semibold text-[#1E463A]">Kustomisasi Rangkaian & Uang</h2>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-[#D96B8A]/10 text-[#D96B8A] font-medium">
                  Kalkulator Otomatis
                </span>
              </div>

              {/* Pilihan Warna Wrapping */}
              <div>
                <label className="block text-sm font-medium text-[#1E463A] mb-2">
                  Pilih Warna Kertas Wrapping
                </label>
                <div className="flex flex-wrap gap-2">
                  {WRAPPING_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setWrappingColor(color)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-all ${
                        wrappingColor === color
                          ? 'bg-[#1E463A] text-white border-[#1E463A]'
                          : 'bg-[#FAF8F5] text-[#1E463A] border-[#1E463A]/15 hover:border-[#1E463A]/40'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>

              {/* Checkbox Tambah Hiasan Uang */}
              <div className="pt-2 border-t border-[#1E463A]/10">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={addMoney}
                    onChange={(e) => setAddMoney(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-[#1E463A]/30 text-[#1E463A] focus:ring-[#1E463A]"
                  />
                  <div>
                    <span className="font-semibold text-sm text-[#1E463A]">
                      Tambah Hiasan Uang Asli pada Buket
                    </span>
                    <p className="text-xs text-[#1E463A]/70 mt-0.5">
                      Otomatis menambahkan jasa rangkai plastik pelindung uang sebesar{' '}
                      <strong>{formatRupiah(CRAFTING_FEE)}</strong>.
                    </p>
                  </div>
                </label>

                {addMoney && (
                  <div className="mt-4 p-4 rounded-xl bg-[#FAF8F5] border border-[#D96B8A]/30 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#1E463A] mb-1.5">
                          Pecahan Uang
                        </label>
                        <select
                          value={denomination}
                          onChange={(e) => setDenomination(Number(e.target.value))}
                          className="w-full rounded-xl border border-[#1E463A]/20 bg-white px-3.5 py-2.5 text-sm text-[#1E463A] focus:outline-none focus:border-[#1E463A]"
                        >
                          {DENOMINATIONS.map((d) => (
                            <option key={d.value} value={d.value}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#1E463A] mb-1.5">
                          Jumlah Lembar (Min. 1, Maks. 100)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={sheetCount}
                          onChange={(e) =>
                            setSheetCount(Math.max(1, Math.min(100, Number(e.target.value) || 1)))
                          }
                          className="w-full rounded-xl border border-[#1E463A]/20 bg-white px-3.5 py-2.5 text-sm text-[#1E463A] focus:outline-none focus:border-[#1E463A]"
                        />
                      </div>
                    </div>

                    <div className="text-xs text-[#1E463A]/80 bg-white p-3 rounded-lg border border-[#1E463A]/10 space-y-1">
                      <div className="flex justify-between">
                        <span>
                          Nominal Uang ({sheetCount} lbr × {formatRupiah(denomination)}):
                        </span>
                        <span className="font-semibold">{formatRupiah(moneyNominalTotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Jasa Rangkai Hiasan Uang:</span>
                        <span className="font-semibold">{formatRupiah(CRAFTING_FEE)}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-[#1E463A]/10 text-[#D96B8A] font-bold">
                        <span>Total Biaya Tambahan (Extra Cost):</span>
                        <span>+{formatRupiah(extraCost)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* LOGIKA 2: PEMILIH VARIAN & JADWAL SEWA ANTI-BENTROK (RENTAL) */}
          {product.product_type === 'RENTAL' && (
            <div className="space-y-5 bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
              <div className="flex items-center gap-2.5">
                <CalendarDays className="w-5 h-5 text-[#D96B8A]" />
                <h2 className="font-semibold text-[#1E463A]">
                  Pilih Varian Ukuran & Jadwal Sewa
                </h2>
              </div>

              {product.variants.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-[#1E463A] mb-2">
                    Varian Ukuran / Paket
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {product.variants.map((variant) => {
                      const active = selectedVariantId === variant.variant_id;
                      return (
                        <button
                          key={variant.variant_id}
                          type="button"
                          onClick={() => setSelectedVariantId(variant.variant_id)}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            active
                              ? 'bg-[#1E463A] text-white border-[#1E463A]'
                              : 'bg-[#FAF8F5] text-[#1E463A] border-[#1E463A]/15 hover:border-[#1E463A]/40'
                          }`}
                        >
                          <div className="font-bold text-sm">{variant.size_label}</div>
                          <div
                            className={`text-xs mt-0.5 ${
                              active ? 'text-white/80' : 'text-[#1E463A]/65'
                            }`}
                          >
                            {variant.additional_price > 0
                              ? `+${formatRupiah(variant.additional_price)}`
                              : 'Harga Dasar'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E463A] mb-1.5">
                    Tanggal Mulai Sewa (Ambil)
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={rentalStart}
                    onChange={(e) => {
                      setRentalStart(e.target.value);
                      if (rentalEnd && e.target.value > rentalEnd) {
                        setRentalEnd(e.target.value);
                      }
                    }}
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1E463A] focus:outline-none focus:border-[#1E463A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1E463A] mb-1.5">
                    Tanggal Selesai Sewa (Kembali)
                  </label>
                  <input
                    type="date"
                    min={rentalStart || todayStr}
                    value={rentalEnd}
                    onChange={(e) => setRentalEnd(e.target.value)}
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1E463A] focus:outline-none focus:border-[#1E463A]"
                  />
                </div>
              </div>

              {/* Status Ketersediaan Real-Time */}
              {checkingAvail && (
                <div className="flex items-center gap-2 text-xs text-[#1E463A]/70 bg-[#FAF8F5] p-3.5 rounded-xl">
                  <Loader2 className="w-4 h-4 animate-spin text-[#D96B8A]" />
                  Memeriksa jadwal sewa & masa laundry unit...
                </div>
              )}

              {!checkingAvail && availability && (
                <div
                  className={`p-4 rounded-xl border text-sm flex items-start gap-3 ${
                    availability.available
                      ? 'bg-[#1E463A]/5 border-[#1E463A]/20 text-[#1E463A]'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {availability.available ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-[#1E463A] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          Unit Tersedia ({availability.availableStock} unit siap disewa)
                        </p>
                        <p className="text-xs opacity-80 mt-0.5">
                          Durasi sewa terhitung <strong>{availability.rentalDays} hari</strong>.
                          Sistem otomatis mengunci +1 hari setelah tanggal kembali untuk sterilisasi
                          & laundry.
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">
                          {availability.error || 'Stok Habis pada Tanggal Ini'}
                        </p>
                        <p className="text-xs opacity-85 mt-0.5">
                          Semua unit pada varian ini sedang disewa atau dalam masa laundry (+1
                          hari). Silakan pilih tanggal atau ukuran lain.
                        </p>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Input Catatan / Ucapan Kartu */}
          <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
            <label className="block text-sm font-semibold text-[#1E463A] mb-2">
              {product.product_type === 'RENTAL'
                ? 'Catatan Tambahan Penyewaan (Opsional)'
                : 'Ucapan Kartu Wisuda / Catatan Khusus (Opsional)'}
            </label>
            <textarea
              rows={3}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder={
                product.product_type === 'RENTAL'
                  ? 'Contoh: Tinggi badan 170cm, diambil jam 08.00 pagi...'
                  : 'Contoh: Selamat Wisuda Sarjana Komputer, semoga sukses selalu! - Dari Sahabat'
              }
              className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-4 py-3 text-sm text-[#1E463A] placeholder:text-[#1E463A]/40 focus:outline-none focus:border-[#1E463A]"
            />
          </div>

          {/* Ringkasan Kalkulasi Real-Time & Tombol Masukkan Keranjang */}
          <div className="bg-[#1E463A] text-white p-6 rounded-2xl shadow-md space-y-4">
            <div className="space-y-2 text-sm border-b border-white/15 pb-4">
              <div className="flex justify-between text-white/80">
                <span>
                  Harga Dasar{' '}
                  {product.product_type === 'RENTAL' ? `(${rentalDays} hari)` : ''}
                </span>
                <span>
                  {formatRupiah(
                    product.product_type === 'RENTAL'
                      ? (product.base_price + variantAdditionalPrice) * rentalDays
                      : product.base_price
                  )}
                </span>
              </div>

              {extraCost > 0 && (
                <div className="flex justify-between text-[#F7B2C4]">
                  <span>Biaya Tambahan (Hiasan Uang & Jasa Rangkai)</span>
                  <span>+{formatRupiah(extraCost)}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <span className="text-white/80">Jumlah (Qty)</span>
                <div className="flex items-center gap-3 bg-white/10 rounded-xl px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    className="p-1 hover:text-[#F7B2C4]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="font-bold w-6 text-center">{qty}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQty((prev) => {
                        const maxAllowed =
                          product.product_type === 'RENTAL'
                            ? availability?.availableStock || 1
                            : product.product_type === 'READY_STOCK'
                            ? product.stock
                            : 50;
                        return Math.min(maxAllowed, prev + 1);
                      })
                    }
                    className="p-1 hover:text-[#F7B2C4]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-white/70 uppercase tracking-wider">Subtotal Item</p>
                <p className="text-2xl sm:text-3xl font-bold text-white">
                  {formatRupiah(subtotal)}
                </p>
              </div>

              <button
                type="button"
                disabled={submitting || isRentalDisabled}
                onClick={handleAddToCart}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl font-semibold text-sm bg-[#D96B8A] hover:bg-[#c85a79] text-white transition-all disabled:opacity-45 disabled:cursor-not-allowed shadow-sm"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <ShoppingBag className="w-5 h-5" />
                )}
                {product.product_type === 'RENTAL' && !rentalStart
                  ? 'Pilih Tanggal Sewa'
                  : isRentalDisabled
                  ? 'Jadwal Tidak Tersedia'
                  : 'Masukkan Keranjang'}
              </button>
            </div>

            {feedback && (
              <div
                className={`p-3.5 rounded-xl text-xs font-medium flex items-center justify-between gap-3 ${
                  feedback.type === 'success'
                    ? 'bg-white text-[#1E463A]'
                    : 'bg-red-500/20 border border-red-300 text-white'
                }`}
              >
                <span>{feedback.text}</span>
                {feedback.type === 'success' && (
                  <Link
                    href="/cart"
                    className="underline font-bold text-[#D96B8A] shrink-0"
                  >
                    Lihat Keranjang →
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#1E463A]/70">
            <ShieldCheck className="w-4 h-4 text-[#1E463A]" />
            <span>
              Pembayaran terverifikasi otomatis melalui QRIS / Virtual Account DOKU.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}