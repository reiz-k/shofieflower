'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Eye,
  Truck,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Loader2,
  MapPin,
} from 'lucide-react';

interface AdminOrder {
  order_id: number;
  invoice_number: string;
  order_date: string;
  shipping_address: string;
  distance_km: number;
  shipping_cost: number;
  total: number;
  status:
    | 'MENUNGGU_KONFIRMASI'
    | 'MENUNGGU_PEMBAYARAN'
    | 'DIPROSES'
    | 'DIKIRIM'
    | 'SELESAI'
    | 'DIBATALKAN';
  rejection_reason?: string | null;
  user: { name: string; email: string; phone: string };
  items: Array<{
    order_item_id: number;
    qty: number;
    price: number;
    extra_cost: number;
    custom_note: string | null;
    reference_image: string | null;
    product: { name: string; product_type: string };
    variant: { size_or_type: string } | null;
  }>;
  payment: {
    status: 'PENDING' | 'BERHASIL' | 'GAGAL' | 'EXPIRED';
    method: string;
    paid_at: string | null;
  } | null;
  shipment: {
    courier: string;
    tracking_no: string;
  } | null;
}

const STATUS_TABS = [
  'ALL',
  'MENUNGGU_KONFIRMASI',
  'MENUNGGU_PEMBAYARAN',
  'DIPROSES',
  'DIKIRIM',
  'SELESAI',
  'DIBATALKAN',
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [nextStatus, setNextStatus] = useState<AdminOrder['status']>('DIPROSES');
  const [courier, setCourier] = useState('');
  const [trackingNo, setTrackingNo] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [updating, setUpdating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders?status=${activeFilter}`);
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const openDetailModal = (order: AdminOrder) => {
    setSelectedOrder(order);
    setNextStatus(order.status);
    setCourier(order.shipment?.courier || 'Kurir Internal ShofieFlower / GoSend');
    setTrackingNo(order.shipment?.tracking_no || '');
    setRejectionReason(order.rejection_reason || '');
    setErrorMsg(null);
  };

  const handleQuickDecision = async (targetStatus: 'MENUNGGU_PEMBAYARAN' | 'DIBATALKAN') => {
    if (!selectedOrder) return;
    if (targetStatus === 'DIBATALKAN' && !rejectionReason.trim()) {
      setErrorMsg('Tuliskan alasan penolakan terlebih dahulu.');
      return;
    }

    setUpdating(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.order_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: targetStatus,
          rejection_reason: rejectionReason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal memperbarui pesanan.');
      } else {
        setSelectedOrder(null);
        await fetchOrders();
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    setUpdating(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.order_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          courier,
          tracking_no: trackingNo,
          rejection_reason: rejectionReason,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal memperbarui pesanan.');
      } else {
        setSelectedOrder(null);
        await fetchOrders();
      }
    } finally {
      setUpdating(false);
    }
  };

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const isPaymentPaid = selectedOrder?.payment?.status === 'BERHASIL';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#1E463A]">
          Daftar Pesanan & Pengiriman
        </h1>
        <p className="text-sm text-[#1E463A]/70 mt-1">
          Konfirmasi pesanan custom sebelum pembayaran, verifikasi pembayaran DOKU, dan kelola
          pengiriman kurir.
        </p>
      </div>

      {/* Filter Status */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveFilter(tab)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
              activeFilter === tab
                ? 'bg-[#1E463A] text-white'
                : 'bg-white text-[#1E463A] border border-[#1E463A]/15 hover:border-[#1E463A]/40'
            }`}
          >
            {tab === 'ALL' ? 'Semua Pesanan' : tab.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* Tabel Pesanan */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-[#1E463A]/12 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E463A]/10 bg-[#FAF8F5] text-xs uppercase tracking-wider text-[#1E463A]/70">
                <th className="py-3.5 px-4">Invoice & Tanggal</th>
                <th className="py-3.5 px-4">Pemesan</th>
                <th className="py-3.5 px-4">Total Tagihan</th>
                <th className="py-3.5 px-4">Status Bayar</th>
                <th className="py-3.5 px-4">Status Pesanan</th>
                <th className="py-3.5 px-4 text-right">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E463A]/10 text-sm">
              {orders.map((order) => (
                <tr key={order.order_id} className="hover:bg-[#FAF8F5]/60">
                  <td className="py-3.5 px-4">
                    <p className="font-mono font-bold text-xs text-[#1E463A]">
                      {order.invoice_number}
                    </p>
                    <p className="text-xs text-[#1E463A]/60">
                      {new Date(order.order_date).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </td>

                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[#1E463A]">{order.user.name}</p>
                    <p className="text-xs text-[#1E463A]/65">{order.user.phone}</p>
                  </td>

                  <td className="py-3.5 px-4 font-bold text-[#1E463A]">
                    {formatRupiah(order.total)}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        order.payment?.status === 'BERHASIL'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {order.payment?.status === 'BERHASIL' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {order.payment?.status || 'BELUM ADA'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        order.status === 'MENUNGGU_KONFIRMASI'
                          ? 'bg-orange-100 text-orange-800'
                          : order.status === 'DIBATALKAN'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-[#1E463A]/10 text-[#1E463A]'
                      }`}
                    >
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openDetailModal(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D96B8A] text-white text-xs font-semibold hover:bg-[#c85a79]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Kelola
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal Detail & Proses Pesanan */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-xl max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between border-b border-[#1E463A]/10 pb-4">
              <div>
                <span className="text-xs font-mono text-[#D96B8A] font-bold">
                  {selectedOrder.invoice_number}
                </span>
                <h2 className="font-serif text-2xl font-bold text-[#1E463A]">
                  Detail & Proses Pesanan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl hover:bg-[#FAF8F5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Info Alamat & Ongkir */}
            <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#1E463A]/12 text-xs space-y-1.5">
              <p className="font-bold text-[#1E463A] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#D96B8A]" />
                Alamat & Jadwal Pengiriman ({selectedOrder.distance_km} km):
              </p>
              <p className="text-[#1E463A]/85 leading-relaxed">
                {selectedOrder.shipping_address}
              </p>
            </div>

            {/* Rincian Item & Catatan Custom Lengkap */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#1E463A]/70">
                Rincian Item & Catatan Custom Florist
              </h3>
              {selectedOrder.items.map((item) => (
                <div
                  key={item.order_item_id}
                  className="p-4 rounded-2xl border border-[#1E463A]/15 space-y-1.5"
                >
                  <div className="flex justify-between font-bold text-sm">
                    <span>
                      {item.product.name}{' '}
                      {item.variant ? `(${item.variant.size_or_type})` : ''} × {item.qty}
                    </span>
                    <span>
                      {formatRupiah((item.price + item.extra_cost) * item.qty)}
                    </span>
                  </div>
                  {item.extra_cost > 0 && (
                    <p className="text-xs font-semibold text-[#D96B8A]">
                      Biaya Tambahan (Hiasan Uang & Jasa): +{formatRupiah(item.extra_cost)}
                    </p>
                  )}
                  {item.custom_note && (
                    <div className="p-2.5 rounded-xl bg-pink-50/80 border border-[#D96B8A]/25 text-xs text-[#1E463A]">
                      <strong>Catatan Customer:</strong> {item.custom_note}
                    </div>
                  )}
                  {item.reference_image && (
                    <a
                      href={item.reference_image}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-2.5 rounded-xl bg-pink-50/80 border border-[#D96B8A]/25 text-xs text-[#1E463A] hover:border-[#D96B8A]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.reference_image}
                        alt="Foto referensi customer"
                        className="w-20 h-20 rounded-lg object-cover"
                      />
                      <span>
                        <strong>Foto Referensi Customer</strong>
                        <br />
                        Klik untuk memperbesar
                      </span>
                    </a>
                  )}
                </div>
              ))}
            </div>

            {/* Panel Konfirmasi Admin Sebelum Pembayaran */}
            {selectedOrder.status === 'MENUNGGU_KONFIRMASI' && (
              <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-orange-950">
                    Pesanan ini memuat catatan/referensi custom dan menunggu konfirmasi bahan dari Anda.
                  </p>
                  <a
                    href={`https://wa.me/${selectedOrder.user.phone.replace(/^0/, '62').replace(/\D/g, '')}?text=${encodeURIComponent(
                      `Halo ${selectedOrder.user.name}, saya admin ShofieFlower ingin mengonfirmasi pesanan ${selectedOrder.invoice_number}.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    Chat Customer via WA
                  </a>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-orange-950 mb-1">
                    Alasan Penolakan (wajib diisi jika menolak pesanan)
                  </label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Contoh: Stok bunga biru kosong, hanya tersedia warna pink/putih"
                    className="w-full rounded-xl border border-orange-300 bg-white px-3.5 py-2 text-xs"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleQuickDecision('MENUNGGU_PEMBAYARAN')}
                    className="px-4 py-2 rounded-xl bg-[#1E463A] text-white text-xs font-semibold hover:bg-[#16352c]"
                  >
                    Setujui & Buka Pembayaran
                  </button>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => handleQuickDecision('DIBATALKAN')}
                    className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                  >
                    Tolak Pesanan
                  </button>
                </div>
              </div>
            )}

            {/* Form Update Status & Input Pengiriman (shipments) */}
            <form onSubmit={handleUpdateOrder} className="space-y-4 pt-2 border-t border-[#1E463A]/10">
              {!isPaymentPaid && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    Pembayaran pesanan ini masih berstatus{' '}
                    <strong>{selectedOrder.payment?.status || 'PENDING'}</strong>. Sesuai
                    aturan validasi, status tidak bisa diubah ke <strong>DIPROSES</strong>{' '}
                    sebelum pembayaran <strong>BERHASIL</strong>.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Ubah Status Pesanan
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as AdminOrder['status'])}
                  className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm font-medium"
                >
                  <option value="MENUNGGU_KONFIRMASI">MENUNGGU KONFIRMASI</option>
                  <option value="MENUNGGU_PEMBAYARAN">MENUNGGU PEMBAYARAN</option>
                  <option value="DIPROSES" disabled={!isPaymentPaid}>
                    DIPROSES (Florist Merangkai / Siapkan Unit)
                  </option>
                  <option value="DIKIRIM" disabled={!isPaymentPaid}>
                    DIKIRIM (Serahkan ke Kurir)
                  </option>
                  <option value="SELESAI" disabled={!isPaymentPaid}>
                    SELESAI
                  </option>
                  <option value="DIBATALKAN">DIBATALKAN</option>
                </select>
              </div>

              {nextStatus === 'DIBATALKAN' && (
                <div>
                  <label className="block text-xs font-semibold mb-1 text-red-700">
                    Alasan Pembatalan / Penolakan (wajib diisi)
                  </label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Contoh: Bahan tidak tersedia sesuai request"
                    className="w-full rounded-xl border border-red-300 bg-red-50/40 px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nama Kurir / Armada (Tabel Shipments)
                  </label>
                  <input
                    type="text"
                    value={courier}
                    onChange={(e) => setCourier(e.target.value)}
                    placeholder="Contoh: Kurir ShofieFlower / GoSend"
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Nomor Resi / Plat & WA Kurir
                  </label>
                  <input
                    type="text"
                    value={trackingNo}
                    onChange={(e) => setTrackingNo(e.target.value)}
                    placeholder="Contoh: BM 1234 XX / 0812XXXX"
                    className="w-full rounded-xl border border-[#1E463A]/20 bg-[#FAF8F5] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="px-5 py-2.5 rounded-xl border border-[#1E463A]/20 text-sm font-medium"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#1E463A] hover:bg-[#16352c] text-white text-sm font-semibold"
                >
                  {updating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Truck className="w-4 h-4" />
                  )}
                  Simpan Perubahan Pesanan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}