import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import {
  Package,
  ShoppingBag,
  CalendarClock,
  Banknote,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';

export default async function AdminDashboardOverview() {
  const todayStart = new Date();
  todayStart.setUTCHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setUTCHours(23, 59, 59, 999);

  const [
    totalProducts,
    pendingProcessOrders,
    revenueAgg,
    dueTodayRentals,
    activeLaundryCount,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.order.count({ where: { status: 'DIPROSES' } }),
    prisma.payment.aggregate({
      where: { status: 'BERHASIL' },
      _sum: { amount: true },
    }),
    prisma.rentalBooking.count({
      where: {
        status: { in: ['RESERVED', 'ACTIVE'] },
        end_date: { lte: todayEnd },
      },
    }),
    prisma.rentalBooking.count({
      where: { status: 'LAUNDRY' },
    }),
  ]);

  const totalRevenue = Number(revenueAgg._sum.amount || 0);
  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#1E463A]">
          Dashboard Operasional ShofieFlower
        </h1>
        <p className="text-sm text-[#1E463A]/70 mt-1">
          Pantau pesanan buket custom, status pengiriman Pekanbaru, dan jadwal pengembalian
          unit sewa secara real-time.
        </p>
      </div>

      {/* Kartu Statistik */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-[#1E463A]/10 text-[#1E463A] flex items-center justify-center mb-3">
            <Banknote className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-[#1E463A]/65">Total Pembayaran Lunas</p>
          <p className="text-2xl font-bold text-[#1E463A] mt-1">
            {formatRupiah(totalRevenue)}
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-[#D96B8A]/15 text-[#D96B8A] flex items-center justify-center mb-3">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-[#1E463A]/65">Pesanan Siap Dirangkai</p>
          <p className="text-2xl font-bold text-[#1E463A] mt-1">
            {pendingProcessOrders} Pesanan
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-[#1E463A]/65">Sewa Jatuh Tempo / Terlambat</p>
          <p className="text-2xl font-bold text-amber-700 mt-1">{dueTodayRentals} Unit</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-[#1E463A]/10 text-[#1E463A] flex items-center justify-center mb-3">
            <Package className="w-5 h-5" />
          </div>
          <p className="text-xs font-medium text-[#1E463A]/65">Katalog Aktif & Unit Laundry</p>
          <p className="text-2xl font-bold text-[#1E463A] mt-1">
            {totalProducts} Produk • {activeLaundryCount} Laundry
          </p>
        </div>
      </div>

      {/* Pintasan Cepat */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <Link
          href="/admin/products"
          className="group bg-white p-6 rounded-2xl border border-[#1E463A]/12 hover:border-[#D96B8A] transition-all shadow-sm"
        >
          <h2 className="font-serif text-lg font-bold text-[#1E463A] group-hover:text-[#D96B8A] flex items-center justify-between">
            Kelola Produk & Varian
            <ArrowRight className="w-4 h-4" />
          </h2>
          <p className="text-xs text-[#1E463A]/70 mt-2">
            Tambah produk, unggah foto, atur stok ukuran sewa, dan aturan custom.
          </p>
        </Link>

        <Link
          href="/admin/orders"
          className="group bg-white p-6 rounded-2xl border border-[#1E463A]/12 hover:border-[#D96B8A] transition-all shadow-sm"
        >
          <h2 className="font-serif text-lg font-bold text-[#1E463A] group-hover:text-[#D96B8A] flex items-center justify-between">
            Proses Pesanan & Kurir
            <ArrowRight className="w-4 h-4" />
          </h2>
          <p className="text-xs text-[#1E463A]/70 mt-2">
            Periksa rincian hiasan uang & kartu ucapan, validasi pembayaran, dan input resi kurir.
          </p>
        </Link>

        <Link
          href="/admin/rentals"
          className="group bg-white p-6 rounded-2xl border border-[#1E463A]/12 hover:border-[#D96B8A] transition-all shadow-sm"
        >
          <h2 className="font-serif text-lg font-bold text-[#1E463A] group-hover:text-[#D96B8A] flex items-center justify-between">
            Monitoring Sewa & WA
            <ArrowRight className="w-4 h-4" />
          </h2>
          <p className="text-xs text-[#1E463A]/70 mt-2">
            Cek jadwal pengembalian jas/toga, kirim pengingat WhatsApp, dan tandai masuk laundry.
          </p>
        </Link>
        <Link
          href="/admin/categories"
          className="group bg-white p-6 rounded-2xl border border-[#1E463A]/12 hover:border-[#D96B8A] transition-all shadow-sm"
        >
          <h2 className="font-serif text-lg font-bold text-[#1E463A] group-hover:text-[#D96B8A] flex items-center justify-between">
            Kategori
            <ArrowRight className="w-4 h-4" />
          </h2>
          <p className="text-xs text-[#1E463A]/70 mt-2">
            Tambah, ubah nama, atau hapus kategori yang tampil sebagai filter katalog.
          </p>
        </Link>

        <Link
          href="/admin/shipments"
          className="group bg-white p-6 rounded-2xl border border-[#1E463A]/12 hover:border-[#D96B8A] transition-all shadow-sm"
        >
          <h2 className="font-serif text-lg font-bold text-[#1E463A] group-hover:text-[#D96B8A] flex items-center justify-between">
            Pengiriman & resi
            <ArrowRight className="w-4 h-4" />
          </h2>
          <p className="text-xs text-[#1E463A]/70 mt-2">
            Antrean pesanan lunas yang siap dikirim: isi kurir, resi, lalu tandai dikirim.
          </p>
        </Link>
      </div>
    </div>
  );
}