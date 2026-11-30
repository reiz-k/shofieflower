import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  ShoppingBag,
  CreditCard,
  Truck,
  CalendarRange,
  Sparkles,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowRight,
  PackageSearch,
} from 'lucide-react';

export default async function CustomerOrdersPage() {
  const session = await getSession();
  if (!session) {
    redirect('/login?redirect=/orders');
  }

  const userId = Number(session.user_id);

  const orders = await prisma.order.findMany({
    where: { user_id: userId },
    include: {
      items: {
        include: {
          product: true,
          variant: true,
          rental_booking: true,
        },
      },
      payment: true,
      shipment: true,
    },
    orderBy: { order_date: 'desc' },
  });

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const renderOrderStatusBadge = (status: string) => {
    switch (status) {
      case 'MENUNGGU_KONFIRMASI':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-orange-100 text-orange-800">
            <Clock className="w-3.5 h-3.5" />
            Menunggu Konfirmasi Admin
          </span>
        );
      case 'MENUNGGU_PEMBAYARAN':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
            <Clock className="w-3.5 h-3.5" />
            Menunggu Pembayaran
          </span>
        );
      case 'DIPROSES':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
            <Sparkles className="w-3.5 h-3.5" />
            Sedang Dirangkai / Disiapkan
          </span>
        );
      case 'DIKIRIM':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
            <Truck className="w-3.5 h-3.5" />
            Dalam Pengiriman Kurir
          </span>
        );
      case 'SELESAI':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Selesai
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
            <XCircle className="w-3.5 h-3.5" />
            Dibatalkan
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1E463A]">
      <Navbar user={session} />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1E463A]/12 pb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#D96B8A]">
              Akun Pelanggan
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1E463A] mt-1">
              Riwayat Pesanan & Sewa Saya
            </h1>
            <p className="text-sm text-[#1E463A]/70 mt-1">
              Pantau status pembayaran, rincian buket custom, jadwal pengembalian sewa, dan
              nomor resi pengiriman.
            </p>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E463A] hover:bg-[#16352c] text-white text-xs font-semibold transition-colors self-start sm:self-auto"
          >
            <ShoppingBag className="w-4 h-4" />
            Belanja Lagi
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#1E463A]/12 p-12 text-center shadow-sm space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#D96B8A]/12 text-[#D96B8A] flex items-center justify-center mx-auto">
              <PackageSearch className="w-8 h-8" />
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#1E463A]">
              Belum Ada Riwayat Pesanan
            </h2>
            <p className="text-sm text-[#1E463A]/70 max-w-md mx-auto">
              Anda belum memiliki transaksi pembelian buket atau penyewaan perlengkapan
              wisuda di ShofieFlower.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D96B8A] hover:bg-[#c85a79] text-white text-sm font-semibold transition-colors"
            >
              Jelajahi Katalog Sekarang
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const isUnpaid = order.status === 'MENUNGGU_PEMBAYARAN';
              const paymentStatus = order.payment?.status || 'PENDING';

              return (
                <div
                  key={order.order_id}
                  className="bg-white rounded-3xl border border-[#1E463A]/12 shadow-sm overflow-hidden"
                >
                  {/* Header Kartu Order */}
                  <div className="px-6 py-4 bg-[#FAF8F5] border-b border-[#1E463A]/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-xs font-bold px-3 py-1 rounded-lg bg-[#1E463A] text-white">
                        {order.invoice_number}
                      </span>
                      <span className="text-xs text-[#1E463A]/70">
                        Dipesan pada {formatDate(order.order_date)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          paymentStatus === 'BERHASIL'
                            ? 'bg-emerald-100 text-emerald-800'
                            : paymentStatus === 'GAGAL' || paymentStatus === 'EXPIRED'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        Pembayaran: {paymentStatus}
                      </span>
                      {renderOrderStatusBadge(order.status)}
                    </div>
                  </div>

                  {/* Daftar Item Custom / Sewa */}
                  <div className="p-6 divide-y divide-[#1E463A]/10">
                    {order.items.map((item) => {
                      const itemPrice = Number(item.price);
                      const extraCost = Number(item.extra_cost);
                      const rowTotal = (itemPrice + extraCost) * item.qty;

                      return (
                        <div
                          key={item.order_item_id}
                          className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                        >
                          <div className="flex items-start gap-4">
                            <img
                              src={item.product.image || '/uploads/placeholder.jpg'}
                              alt={item.product.name}
                              className="w-16 h-16 rounded-2xl object-cover bg-[#1E463A]/5 shrink-0"
                            />
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-serif text-lg font-bold text-[#1E463A]">
                                  {item.product.name}
                                </h3>
                                {item.variant && (
                                  <span className="px-2 py-0.5 rounded-md bg-[#1E463A]/10 text-xs font-semibold">
                                    Varian: {item.variant.size_or_type}
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-[#1E463A]/70">
                                {item.qty} × {formatRupiah(itemPrice)}
                                {extraCost > 0 && (
                                  <span className="text-[#D96B8A] font-semibold">
                                    {' '}
                                    + Custom Uang/Jasa ({formatRupiah(extraCost)})
                                  </span>
                                )}
                              </p>

                              {/* Detail Jadwal Sewa */}
                              {item.product.product_type === 'RENTAL' &&
                                item.rental_start &&
                                item.rental_end && (
                                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                                    <CalendarRange className="w-3.5 h-3.5 text-amber-600" />
                                    Jadwal Sewa: {formatDate(item.rental_start)} s/d{' '}
                                    {formatDate(item.rental_end)}
                                    {item.rental_booking && (
                                      <span className="ml-1 font-bold">
                                        ({item.rental_booking.status})
                                      </span>
                                    )}
                                  </div>
                                )}

                              {/* Detail Catatan Custom */}
                              {item.custom_note && (
                                <div className="p-2.5 rounded-xl bg-[#FAF8F5] border border-[#D96B8A]/25 text-xs text-[#1E463A]/90 max-w-xl">
                                  <span className="font-bold text-[#D96B8A]">
                                    Catatan Custom:{' '}
                                  </span>
                                  {item.custom_note}
                                </div>
                              )}
                              {item.reference_image && (
                                <a
                                  href={item.reference_image}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-2 text-xs text-[#1E463A]/85 hover:text-[#D96B8A]"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={item.reference_image}
                                    alt="Foto referensi"
                                    className="w-14 h-14 rounded-lg object-cover border border-[#E6E2DC]"
                                  />
                                  <span>Foto referensi</span>
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            <p className="text-sm font-bold text-[#1E463A]">
                              {formatRupiah(rowTotal)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Informasi Pengiriman & Resi (Tabel Shipments) */}
                  <div className="px-6 py-4 bg-[#FAF8F5]/70 border-t border-[#1E463A]/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <p className="text-[#1E463A]/75">
                        <strong>Tujuan:</strong> {order.shipping_address} (Ongkir:{' '}
                        {formatRupiah(Number(order.shipping_cost))})
                      </p>

                      {order.shipment ? (
                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-medium mt-1">
                          <Truck className="w-4 h-4 text-emerald-700" />
                          <span>
                            Kurir: <strong>{order.shipment.courier}</strong> • No. Resi /
                            Kontak: <strong>{order.shipment.tracking_no}</strong>
                          </span>
                        </div>
                      ) : (
                        <p className="text-[#1E463A]/55 italic">
                          Nomor resi / info kurir akan muncul setelah pesanan dikirim.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 pt-2 md:pt-0 border-t md:border-t-0 border-[#1E463A]/10">
                      <div>
                        <span className="text-xs text-[#1E463A]/65 block">
                          Total Pembayaran
                        </span>
                        <span className="text-lg font-bold text-[#1E463A]">
                          {formatRupiah(Number(order.total))}
                        </span>
                      </div>

                      {isUnpaid && (
                        <Link
                          href={`/orders/${order.order_id}/payment`}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D96B8A] hover:bg-[#c85a79] text-white text-xs font-bold shadow-sm transition-all"
                        >
                          <CreditCard className="w-4 h-4" />
                          Bayar Sekarang
                        </Link>
                      )}

                      {order.status === 'MENUNGGU_KONFIRMASI' && (
                        <span className="px-4 py-2 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 text-xs font-medium">
                          Admin sedang mengecek ketersediaan bahan & referensi Anda. Tombol bayar muncul setelah disetujui.
                        </span>
                      )}

                      {order.status === 'DIBATALKAN' && order.rejection_reason && (
                        <span className="px-4 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                          Alasan Ditolak: {order.rejection_reason}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}