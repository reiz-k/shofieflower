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
  Sparkles,
  ArrowLeft,
} from 'lucide-react';

interface OrderPaymentProps {
  dokuScriptUrl: string;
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

declare global {
  interface Window {
    loadJokulCheckout?: (paymentUrl: string) => void;
  }
}

export default function OrderPaymentClient({ order, dokuScriptUrl }: OrderPaymentProps) {
  const router = useRouter();
  const [simulating, setSimulating] = useState(false);
  const [generatingLink, setGeneratingLink] = useState(false);
  const [dokuError, setDokuError] = useState('');

  const isPaid =
    order.status !== 'MENUNGGU_PEMBAYARAN' || order.payment?.status === 'BERHASIL';

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount);

  const handleRegenerateDoku = async () => {
    setGeneratingLink(true);
    setDokuError('');
    try {
      const res = await fetch('/api/payment/doku/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: order.order_id }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        setDokuError(data?.error || 'Gagal membuat sesi DOKU. Cek DOKU_CLIENT_ID, DOKU_SECRET_KEY, dan DOKU_API_URL di pengaturan server.');
      }
    } catch {
      setDokuError('Tidak bisa terhubung ke server. Coba lagi.');
    } finally {
      setGeneratingLink(false);
    }
  };

  // Simulasi callback Webhook DOKU Sandbox agar penguji dapat memverifikasi alur lunas
  const handleSimulateDokuSuccess = async () => {
    setSimulating(true);
    try {
      const res = await fetch('/api/payment/doku/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sandbox_simulate: true,
          order: { invoice_number: order.invoice_number },
          transaction: { status: 'SUCCESS' },
        }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSimulating(false);
    }
  };

  // Buka DOKU Checkout sebagai pop-up di halaman ini; bila skrip gagal dimuat, buka di tab baru.
  const openDokuPopup = async (paymentUrl: string) => {
    const fallback = () => window.open(paymentUrl, '_blank', 'noopener,noreferrer');
    try {
      if (!window.loadJokulCheckout) {
        await new Promise<void>((resolve, reject) => {
          const el = document.createElement('script');
          el.src = dokuScriptUrl;
          el.onload = () => resolve();
          el.onerror = () => reject(new Error('script'));
          document.head.appendChild(el);
        });
      }
      if (window.loadJokulCheckout) window.loadJokulCheckout(paymentUrl);
      else fallback();
    } catch {
      fallback();
    }
  };

  const isExternalDokuUrl =
    order.payment?.payment_url &&
    order.payment.payment_url.startsWith('https://') &&
    !order.payment.payment_url.includes('localhost');

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#1E463A]/80 hover:text-[#D96B8A] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Beranda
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
                {isPaid ? 'Pembayaran Berhasil Diterima!' : 'Selesaikan Pembayaran'}
              </h1>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold ${
                isPaid
                  ? 'bg-emerald-400 text-[#1E463A]'
                  : 'bg-[#D96B8A] text-white'
              }`}
            >
              {isPaid ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  LUNAS • {order.status}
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
                Total Tagihan DOKU QRIS / Virtual Account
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

          {/* Area QRIS Dinamis / Tautan DOKU Checkout */}
          {!isPaid ? (
            <div className="border border-[#1E463A]/15 rounded-2xl p-6 text-center space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D96B8A]/10 text-[#D96B8A] text-xs font-semibold">
                <QrCode className="w-4 h-4" />
                Pembayaran DOKU Virtual Account (Sandbox)
              </div>

              <p className="text-xs text-[#1E463A]/75 max-w-md mx-auto">
                Klik tombol di bawah, lalu pilih bank Virtual Account di jendela pembayaran DOKU. Setelah mendapat nomor VA, bayar lewat simulator DOKU Sandbox. Nominal sudah terkunci sebesar{' '}
                <strong>{formatRupiah(order.total_amount)}</strong> (termasuk buket, hiasan
                uang, jasa rangkai, dan ongkos kirim).
              </p>

              {dokuError && (
                <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 max-w-md mx-auto">{dokuError}</p>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                {isExternalDokuUrl ? (
                  <>
                    <button
                      type="button"
                      onClick={() => openDokuPopup(order.payment!.payment_url!)}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1E463A] text-white text-sm font-semibold hover:bg-[#16352c] transition-colors"
                    >
                      <QrCode className="w-4 h-4" />
                      Bayar via DOKU (Virtual Account)
                    </button>
                    <a
                      href={order.payment!.payment_url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#1E463A]/20 text-xs font-semibold text-[#1E463A] hover:bg-[#FAF8F5]"
                    >
                      Buka halaman DOKU di tab baru
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={generatingLink}
                    onClick={handleRegenerateDoku}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1E463A] text-white text-sm font-semibold hover:bg-[#16352c] transition-colors"
                  >
                    {generatingLink && <Loader2 className="w-4 h-4 animate-spin" />}
                    Buat Tagihan DOKU
                  </button>
                )}

                {/* Tombol Simulasi Webhook Lunas untuk Pengujian Sandbox */}
                <button
                  type="button"
                  disabled={simulating}
                  onClick={handleSimulateDokuSuccess}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D96B8A] hover:bg-[#c85a79] text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  {simulating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  Simulasikan Pembayaran Berhasil (Webhook DOKU)
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm space-y-2">
              <p className="font-bold text-base">
                Pesanan Anda sedang diproses oleh tim florist & admin ShofieFlower!
              </p>
              <p className="text-xs opacity-85">
                Status pembayaran telah diverifikasi otomatis oleh sistem DOKU dan jadwal sewa
                (jika ada) telah dikunci.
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