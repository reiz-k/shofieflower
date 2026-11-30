'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  QrCode,
  ExternalLink,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Loader2,
  ArrowLeft,
  XCircle,
} from 'lucide-react';

interface OrderPaymentProps {
  order: {
    order_id: number;
    invoice_number: string;
    recipient_name: string;
    recipient_phone: string;
    delivery_method: string;
    delivery_address: string;
    shipping_cost: number;
    total_amount: number;
    status: string;
    rejection_reason?: string | null;
    items: Array<{
      order_item_id: number;
      qty: number;
      subtotal: number;
      custom_note: string | null;
      product_name: string;
      variant_label: string | null;
    }>;
    payment: {
      payment_id: number;
      payment_url: string | null;
      status: string;
      external_reference: string | null;
    } | null;
  };
}

export default function OrderPaymentClient({ order }: OrderPaymentProps) {
  const router = useRouter();
  const [generatingLink, setGeneratingLink] = useState(false);

  const isWaitingConfirmation = order.status === 'MENUNGGU_KONFIRMASI';
  const isCancelled = order.status === 'DIBATALKAN';
  const isPaid = order.payment?.status === 'BERHASIL';

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleRegenerateDoku = async () => {
    setGeneratingLink(true);
    try {
      const res = await fetch('/api/payment/doku/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: order.order_id }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setGeneratingLink(false);
    }
  };

  const isExternalDokuUrl =
    order.payment?.payment_url &&
    order.payment.payment_url.startsWith('https://') &&
    !order.payment.payment_url.includes('localhost');

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link
        href="/orders"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#1E463A]/80 hover:text-[#D96B8A] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Riwayat Pesanan
      </Link>

      <div className="bg-white rounded-3xl border border-[#1E463A]/12 shadow-sm overflow-hidden">
        {/* Header Status */}
        <div
          className={`p-6 sm:p-8 text-white ${
            isPaid ? 'bg-[#1E463A]' : 'bg-gradient-to-r from-[#1E463A] to-[#28594a]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs uppercase tracking-wider text-white/75">
                Invoice #{order.invoice_number}
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold mt-1">
                {isPaid
                  ? 'Pembayaran Berhasil Diterima!'
                  : isWaitingConfirmation
                  ? 'Menunggu Konfirmasi Admin'
                  : isCancelled
                  ? 'Pesanan Dibatalkan'
                  : 'Selesaikan Pembayaran'}
              </h1>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold ${
                isPaid
                  ? 'bg-emerald-400 text-[#1E463A]'
                  : isWaitingConfirmation
                  ? 'bg-orange-400 text-[#1E463A]'
                  : isCancelled
                  ? 'bg-red-500 text-white'
                  : 'bg-[#D96B8A] text-white'
              }`}
            >
              {isPaid ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  LUNAS • {order.status}
                </>
              ) : isWaitingConfirmation ? (
                <>
                  <Clock className="w-4 h-4" />
                  MENUNGGU KONFIRMASI ADMIN
                </>
              ) : isCancelled ? (
                <>
                  <XCircle className="w-4 h-4" />
                  DIBATALKAN
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" />
                  MENUNGGU PEMBAYARAN
                </>
              )}
            </span>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Nominal Tagihan Otomatis */}
          <div className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#1E463A]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-[#1E463A]/70">
                Total Tagihan Pembayaran
              </span>
              <p className="text-3xl font-bold text-[#1E463A] mt-0.5">
                {formatRupiah(order.total_amount)}
              </p>
            </div>
            <div className="text-xs text-[#1E463A]/75 sm:text-right">
              <p className="font-semibold text-[#1E463A]">{order.recipient_name}</p>
              <p>{order.recipient_phone}</p>
              <p className="mt-0.5 max-w-xs">{order.delivery_address}</p>
            </div>
          </div>

          {/* Area QRIS / Status Konfirmasi */}
          {isWaitingConfirmation ? (
            <div className="p-6 rounded-2xl bg-orange-50 border border-orange-200 text-orange-950 text-sm space-y-2 text-center">
              <p className="font-bold text-base">
                Pesanan Sedang Menunggu Konfirmasi Admin
              </p>
              <p className="text-xs opacity-90 max-w-md mx-auto">
                Karena Anda menyertakan catatan khusus atau foto referensi, admin ShofieFlower sedang mengecek ketersediaan bahan terlebih dahulu. Silakan refresh halaman ini atau cek menu <strong>Pesanan Saya</strong> setelah admin menyetujui.
              </p>
            </div>
          ) : isCancelled ? (
            <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-sm space-y-2 text-center">
              <p className="font-bold text-base">Pesanan Dibatalkan / Ditolak Admin</p>
              {order.rejection_reason && (
                <p className="text-xs font-medium">Alasan: {order.rejection_reason}</p>
              )}
            </div>
          ) : !isPaid ? (
            <div className="border border-[#1E463A]/15 rounded-2xl p-6 text-center space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1E463A]/10 text-[#1E463A] text-xs font-semibold">
                <QrCode className="w-4 h-4" />
                Scan QRIS ShofieFlower
              </div>

              <div className="mx-auto w-64 rounded-2xl border-2 border-[#1E463A]/15 bg-white flex flex-col items-center justify-center p-4 shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/qris-shofieflower.png"
                  alt="QRIS ShofieFlower"
                  className="w-52 h-52 object-contain rounded-xl"
                />
                <span className="text-[11px] font-bold text-[#1E463A] mt-3">
                  QRIS SHOFIEFLOWER
                </span>
                <span className="text-sm font-bold text-[#1E463A]">
                  {formatRupiah(order.total_amount)}
                </span>
              </div>

              <p className="text-xs text-[#1E463A]/75 max-w-md mx-auto">
                Silakan scan kode QRIS di atas melalui aplikasi Mobile Banking atau E-Wallet Anda sesuai nominal{' '}
                <strong>{formatRupiah(order.total_amount)}</strong>.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                {isExternalDokuUrl ? (
                  <a
                    href={order.payment!.payment_url!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1E463A] text-white text-sm font-semibold hover:bg-[#16352c] transition-colors"
                  >
                    Bayar via DOKU Checkout (VA / QRIS Otomatis)
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={generatingLink}
                    onClick={handleRegenerateDoku}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#1E463A]/20 text-xs font-semibold text-[#1E463A] hover:bg-[#FAF8F5]"
                  >
                    {generatingLink && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Muat Sesi Pembayaran DOKU
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm space-y-2">
              <p className="font-bold text-base">
                Pesanan Anda sedang diproses oleh tim florist & admin ShofieFlower!
              </p>
              <p className="text-xs opacity-85">
                Status pembayaran telah diverifikasi dan jadwal sewa (jika ada) telah dikunci.
              </p>
            </div>
          )}

          {/* Rincian Item Pesanan */}
          <div className="space-y-3 pt-2">
            <h3 className="font-serif text-lg font-bold text-[#1E463A]">Rincian Item</h3>
            <div className="divide-y divide-[#1E463A]/10 border border-[#1E463A]/10 rounded-2xl px-4">
              {order.items.map((item) => (
                <div key={item.order_item_id} className="py-3.5 flex justify-between gap-4 text-sm">
                  <div>
                    <p className="font-semibold text-[#1E463A]">
                      {item.product_name}{' '}
                      {item.variant_label ? `(${item.variant_label})` : ''} × {item.qty}
                    </p>
                    {item.custom_note && (
                      <p className="text-xs text-[#1E463A]/70 mt-0.5">{item.custom_note}</p>
                    )}
                  </div>
                  <span className="font-bold text-[#1E463A] shrink-0">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
              <div className="py-3 flex justify-between text-sm text-[#1E463A]/80">
                <span>Ongkos Kirim</span>
                <span className="font-semibold">{formatRupiah(order.shipping_cost)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#1E463A]/65">
            <ShieldCheck className="w-4 h-4 text-[#1E463A]" />
            <span>Dilindungi oleh verifikasi HMAC-SHA256 DOKU Payment Gateway.</span>
          </div>
        </div>
      </div>
    </div>
  );
}