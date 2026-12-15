'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { STORE_ORIGIN } from '@/lib/store-location';
import {
  MapPin,
  Truck,
  Store,
  ArrowLeft,
  ShieldCheck,
  Loader2,
  Navigation,
  Phone,
  User,
  Calendar,
} from 'lucide-react';

// Muat Leaflet hanya di client-side (menghindari window is not defined di SSR)
const PekanbaruMapPicker = dynamic(() => import('@/components/PekanbaruMapPicker'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-72 rounded-2xl bg-[#1E463A]/5 flex items-center justify-center text-sm text-[#1E463A]/60">
      Memuat Peta Pekanbaru...
    </div>
  ),
});

const PEKANBARU_PRESETS = [
  { name: 'Titik Utama (Samping Portal UIN Suska Riau)', lat: 0.46804, lng: 101.36071 },
  { name: 'Rektorat / PKM UIN Suska Riau (Panam)', lat: 0.4665, lng: 101.3562 },
  { name: 'Kampus UNRI Bina Widya (Panam)', lat: 0.4782, lng: 101.3788 },
  { name: 'Kampus UIR (Marpoyan Damai)', lat: 0.4486, lng: 101.4522 },
  { name: 'Kampus UMRI (Tuanku Tambusai)', lat: 0.4981, lng: 101.4184 },
  { name: 'Mall SKA / Living World (Soekarno-Hatta)', lat: 0.4998, lng: 101.4189 },
  { name: 'Jl. Jend. Sudirman / Pusat Kota Pekanbaru', lat: 0.5104, lng: 101.4478 },
];

interface SavedAddress {
  address_id: number;
  label: string;
  recipient_name: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  is_default: boolean;
}

interface CartSummaryItem {
  cart_item_id: number;
  qty: number;
  custom_note: string | null;
  extra_cost: number;
  subtotal: number;
  product: {
    name: string;
    product_type: string;
  };
  variant: {
    size_label: string;
  } | null;
}

export default function CheckoutPage() {
  const router = useRouter();

  const [items, setItems] = useState<CartSummaryItem[]>([]);
  const [itemsSubtotal, setItemsSubtotal] = useState(0);
  const [loadingCart, setLoadingCart] = useState(true);

  // Form Penerima & Pengiriman
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  // Koordinat Tujuan & Ongkir
  const [destLat, setDestLat] = useState<number>(0.46804); // Default pin tujuan
  const [destLng, setDestLng] = useState<number>(101.36071);
  const [shippingInfo, setShippingInfo] = useState<{
    rawDistanceKm: number;
    billedDistanceKm: number;
    shippingCost: number;
    source: 'road' | 'estimate';
    durationMin: number | null;
    route: [number, number][];
  }>({ rawDistanceKm: 3.4, billedDistanceKm: 4, shippingCost: 2500, source: 'estimate', durationMin: null, route: [] });
  const [calculatingOngkir, setCalculatingOngkir] = useState(false);

  // Alamat tersimpan (profil pelanggan)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [saveThisAddress, setSaveThisAddress] = useState(false);
  const [addressLabel, setAddressLabel] = useState('Rumah');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Muat isi keranjang
  useEffect(() => {
    const loadCart = async () => {
      try {
        const res = await fetch('/api/cart');
        if (!res.ok) {
          router.push('/login?redirect=/checkout');
          return;
        }
        const data = await res.json();
        if (!data.items || data.items.length === 0) {
          router.push('/cart');
          return;
        }
        setItems(data.items);
        setItemsSubtotal(data.totalAmount);
      } finally {
        setLoadingCart(false);
      }
    };
    loadCart();
  }, [router]);

  const applyAddress = useCallback((a: SavedAddress) => {
    setRecipientName(a.recipient_name);
    setRecipientPhone(a.phone);
    setDeliveryAddress(a.address);
    setDestLat(a.lat);
    setDestLng(a.lng);
    setDeliveryMethod('DELIVERY');
  }, []);

  // Muat alamat tersimpan; alamat utama (atau data akun) mengisi formulir otomatis
  useEffect(() => {
    const loadSaved = async () => {
      try {
        const [addrRes, profRes] = await Promise.all([fetch('/api/addresses'), fetch('/api/profile')]);
        if (addrRes.ok) {
          const { addresses } = (await addrRes.json()) as { addresses: SavedAddress[] };
          setSavedAddresses(addresses);
          const main = addresses.find((a) => a.is_default);
          if (main) {
            applyAddress(main);
            return;
          }
        }
        if (profRes.ok) {
          const { user } = await profRes.json();
          setRecipientName((v) => v || user.name);
          setRecipientPhone((v) => v || user.phone);
        }
      } catch {
        /* pengisian otomatis bersifat opsional */
      }
    };
    loadSaved();
  }, [applyAddress]);

  // Hitung ongkir (jarak lewat jalan) setiap kali koordinat tujuan berubah
  const recalculateShipping = useCallback(async (lat: number, lng: number) => {
    setCalculatingOngkir(true);
    try {
      const res = await fetch('/api/shipping/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng }),
      });
      if (res.ok) {
        const data = await res.json();
        setShippingInfo({
          rawDistanceKm: data.rawDistanceKm,
          billedDistanceKm: data.billedDistanceKm,
          shippingCost: data.shippingCost,
          source: data.source === 'road' ? 'road' : 'estimate',
          durationMin: typeof data.durationMin === 'number' ? data.durationMin : null,
          route: Array.isArray(data.route) ? data.route : [],
        });
      }
    } finally {
      setCalculatingOngkir(false);
    }
  }, []);

  useEffect(() => {
    if (deliveryMethod === 'DELIVERY') {
      recalculateShipping(destLat, destLng);
    }
  }, [destLat, destLng, deliveryMethod, recalculateShipping]);

  const handleSelectPreset = (preset: (typeof PEKANBARU_PRESETS)[number]) => {
    setDestLat(preset.lat);
    setDestLng(preset.lng);
    if (!deliveryAddress) {
      setDeliveryAddress(preset.name);
    }
  };

  const activeShippingCost = deliveryMethod === 'DELIVERY' ? shippingInfo.shippingCost : 0;
  const grandTotal = itemsSubtotal + activeShippingCost;

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Buat Order & kunci jadwal sewa di database
      const orderRes = await fetch('/api/orders/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_name: recipientName,
          recipient_phone: recipientPhone,
          delivery_method: deliveryMethod,
          delivery_address: deliveryAddress,
          dest_lat: destLat,
          dest_lng: destLng,
          delivery_date: deliveryDate,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        setErrorMsg(orderData.error || 'Gagal membuat pesanan.');
        setSubmitting(false);
        return;
      }

      // Simpan alamat ke profil bila dicentang (kegagalan di sini tidak boleh menggagalkan pesanan)
      if (saveThisAddress && deliveryMethod === 'DELIVERY') {
        await fetch('/api/addresses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            label: addressLabel || 'Alamat',
            recipient_name: recipientName,
            phone: recipientPhone,
            address: deliveryAddress,
            lat: destLat,
            lng: destLng,
          }),
        }).catch(() => undefined);
      }

      // Pesanan custom/sewa/pre-order/foto referensi harus dikonfirmasi admin dulu, belum bisa dibayar
      if (orderData.needs_review) {
        router.push('/orders');
        return;
      }

      // 2. Buat tagihan DOKU Checkout / QRIS Dinamis
      await fetch('/api/payment/doku/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderData.order_id }),
      });

      // 3. Arahkan ke halaman pembayaran order
      router.push(`/orders/${orderData.order_id}/payment`);
    } catch {
      setErrorMsg('Terjadi gangguan jaringan saat memproses pesanan.');
      setSubmitting(false);
    }
  };

  if (loadingCart) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center text-[#1E463A]">
        <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1E463A] pb-16">
      <header className="border-b border-[#1E463A]/10 bg-white/85 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/cart"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1E463A] hover:text-[#D96B8A]"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Keranjang
          </Link>
          <span className="font-serif text-xl font-bold text-[#1E463A]">
            Checkout ShofieFlower
          </span>
          <div className="w-24" />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Kolom Kiri: Data Penerima & Peta Ongkir */}
          <div className="lg:col-span-7 space-y-6">
            {/* Informasi Penerima */}
            <div className="bg-white rounded-3xl border border-[#1E463A]/12 p-6 shadow-sm space-y-4">
              <h2 className="font-serif text-xl font-bold text-[#1E463A]">
                1. Informasi Penerima & Jadwal
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1E463A] mb-1.5">
                    Nama Lengkap Penerima
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#1E463A]/40 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Contoh: Aulia Rahma, S.Kom"
                      className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#1E463A]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1E463A] mb-1.5">
                    Nomor WhatsApp Aktif
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#1E463A]/40 absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      required
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                      placeholder="0812XXXXXXXX"
                      className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#1E463A]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1E463A] mb-1.5">
                  Tanggal Acara / Pengiriman
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#1E463A]/40 absolute left-3.5 top-3" />
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-[#1E463A]"
                  />
                </div>
              </div>
            </div>

            {/* Metode Pengambilan & Kalkulator Jarak Pekanbaru */}
            <div className="bg-white rounded-3xl border border-[#1E463A]/12 p-6 shadow-sm space-y-5">
              <h2 className="font-serif text-xl font-bold text-[#1E463A]">
                2. Metode Pengiriman & Titik Antar Pekanbaru
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDeliveryMethod('DELIVERY')}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                    deliveryMethod === 'DELIVERY'
                      ? 'bg-[#1E463A] text-white border-[#1E463A]'
                      : 'bg-[#FAF8F5] text-[#1E463A] border-[#1E463A]/15'
                  }`}
                >
                  <Truck className="w-5 h-5 shrink-0 mt-0.5 text-[#D96B8A]" />
                  <div>
                    <div className="font-bold text-sm">Kurir Instan Pekanbaru</div>
                    <div className="text-xs opacity-75 mt-0.5">
                      Hitung jarak otomatis dari UIN Suska
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryMethod('PICKUP')}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                    deliveryMethod === 'PICKUP'
                      ? 'bg-[#1E463A] text-white border-[#1E463A]'
                      : 'bg-[#FAF8F5] text-[#1E463A] border-[#1E463A]/15'
                  }`}
                >
                  <Store className="w-5 h-5 shrink-0 mt-0.5 text-[#D96B8A]" />
                  <div>
                    <div className="font-bold text-sm">Ambil di Toko (Gratis)</div>
                    <div className="text-xs opacity-75 mt-0.5">
                      Area UIN Suska Riau, Panam
                    </div>
                  </div>
                </button>
              </div>

              {deliveryMethod === 'DELIVERY' && (
                <div className="space-y-4 pt-2">
                  {savedAddresses.length > 0 && (
                    <div>
                      <span className="block text-xs font-semibold text-[#1E463A] mb-2">Alamat tersimpan</span>
                      <div className="flex flex-wrap gap-2">
                        {savedAddresses.map((a) => (
                          <button
                            key={a.address_id}
                            type="button"
                            onClick={() => applyAddress(a)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                              deliveryAddress === a.address && Math.abs(destLat - a.lat) < 1e-6
                                ? 'bg-[#1E463A] text-white border-[#1E463A]'
                                : 'bg-[#FAF8F5] text-[#1E463A] border-[#1E463A]/15 hover:border-[#1E463A]/40'
                            }`}
                          >
                            {a.label}
                            {a.is_default ? ' (utama)' : ''}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Preset Lokasi Populer / Kampus Wisuda Pekanbaru */}
                  <div>
                    <label className="block text-xs font-semibold text-[#1E463A] mb-2">
                      Pilih Cepat Area Kampus / Kecamatan Pekanbaru:
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {PEKANBARU_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                            Math.abs(destLat - preset.lat) < 0.0005 &&
                            Math.abs(destLng - preset.lng) < 0.0005
                              ? 'bg-[#D96B8A] text-white border-[#D96B8A]'
                              : 'bg-[#FAF8F5] text-[#1E463A] border-[#1E463A]/15 hover:border-[#1E463A]/40'
                          }`}
                        >
                          {preset.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Peta Interaktif OpenStreetMap */}
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#1E463A]/75 mb-1.5">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <Navigation className="w-3.5 h-3.5 text-[#D96B8A]" />
                        Klik langsung pada peta untuk menggeser pin tujuan:
                      </span>
                      <span className="font-mono">
                        {destLat.toFixed(4)}, {destLng.toFixed(4)}
                      </span>
                    </div>

                    <PekanbaruMapPicker
                      destLat={destLat}
                      destLng={destLng}
                      onLocationChange={(lat, lng) => {
                        setDestLat(lat);
                        setDestLng(lng);
                      }}
                      route={shippingInfo.route}
                    />
                  </div>

                  {/* Hasil Perhitungan Jarak Rute Jalan & Tarif */}
                  <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#1E463A]/15 flex items-center justify-between">
                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-[#D96B8A] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#1E463A]">
                          Titik Asal: Toko ShofieFlower ({STORE_ORIGIN.lat}, {STORE_ORIGIN.lng})
                        </p>
                        <p className="text-xs text-[#1E463A]/75 mt-0.5">
                          {calculatingOngkir ? (
                            'Menghitung jarak...'
                          ) : (
                            <>
                              {shippingInfo.source === 'road' ? 'Jarak lewat jalan:' : 'Perkiraan jarak (rute jalan belum tersedia):'}{' '}
                              <strong>
                                {shippingInfo.rawDistanceKm} km (dibulatkan{' '}
                                {shippingInfo.billedDistanceKm} km)
                              </strong>
                              {shippingInfo.durationMin !== null && shippingInfo.durationMin > 0 && (
                                <> · sekitar {shippingInfo.durationMin} menit</>
                              )}
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-[#1E463A]/60 block">Tarif Kurir</span>
                      <span className="font-bold text-base text-[#D96B8A]">
                        {shippingInfo.shippingCost === 0 ? 'GRATIS' : formatRupiah(shippingInfo.shippingCost)}
                      </span>
                      <span className="text-[10px] text-[#1E463A]/50 block">Gratis s/d 3 km</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#1E463A] mb-1.5">
                      Detail Alamat / Patokan Gedung Wisuda / Rumah
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Contoh: Gedung Pusat Kegiatan Mahasiswa (PKM) UIN Suska, pintu masuk utama..."
                      className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-4 py-2.5 text-sm focus:outline-none focus:border-[#1E463A]"
                    />
                  </div>

                  {savedAddresses.length < 5 && (
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1E463A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={saveThisAddress}
                          onChange={(e) => setSaveThisAddress(e.target.checked)}
                          className="w-4 h-4 accent-[#1E463A]"
                        />
                        Simpan alamat ini ke profil
                      </label>
                      {saveThisAddress && (
                        <input
                          aria-label="Label alamat"
                          value={addressLabel}
                          onChange={(e) => setAddressLabel(e.target.value)}
                          maxLength={50}
                          placeholder="Rumah, Kos, Gedung wisuda"
                          className="rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3 py-1.5 text-xs focus:outline-none focus:border-[#1E463A]"
                        />
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Kolom Kanan: Ringkasan Pesanan & Tombol Buat Pesanan */}
          <div className="lg:col-span-5 bg-[#1E463A] text-white rounded-3xl p-6 shadow-md space-y-5 sticky top-24">
            <h2 className="font-serif text-xl font-bold">Ringkasan Pesanan</h2>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1 border-y border-white/15 py-4 text-sm">
              {items.map((item) => (
                <div key={item.cart_item_id} className="flex justify-between gap-3">
                  <div>
                    <p className="font-semibold text-white">
                      {item.product.name}{' '}
                      {item.variant ? `(${item.variant.size_label})` : ''} × {item.qty}
                    </p>
                    {item.custom_note && (
                      <p className="text-xs text-white/65 line-clamp-1">{item.custom_note}</p>
                    )}
                  </div>
                  <span className="font-semibold shrink-0">{formatRupiah(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-white/80">
                <span>Subtotal Produk & Custom</span>
                <span>{formatRupiah(itemsSubtotal)}</span>
              </div>
              <div className="flex justify-between text-white/80">
                <span>
                  Ongkos Kirim{' '}
                  {deliveryMethod === 'DELIVERY' ? `(${shippingInfo.billedDistanceKm} km)` : '(Pickup)'}
                </span>
                <span>{formatRupiah(activeShippingCost)}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-white/15 flex items-center justify-between">
              <span className="text-sm text-white/80">Total Pembayaran</span>
              <span className="text-2xl sm:text-3xl font-bold text-[#F7B2C4]">
                {formatRupiah(grandTotal)}
              </span>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-500/20 border border-red-300 text-xs text-white">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-[#D96B8A] hover:bg-[#c85a79] text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Membuat Tagihan DOKU...
                </>
              ) : (
                'Buat Pesanan & Lanjut Bayar'
              )}
            </button>

            <div className="flex items-center gap-2 text-xs text-white/70">
              <ShieldCheck className="w-4 h-4 text-[#F7B2C4] shrink-0" />
              <span>
                Nominal tagihan QRIS / Virtual Account DOKU otomatis terisi sesuai total akhir di
                atas.
              </span>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}