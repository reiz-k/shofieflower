import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'OWNER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Akses khusus Owner.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const period = (searchParams.get('period') || 'monthly') as
      | 'daily'
      | 'weekly'
      | 'monthly';

    const now = new Date();
    const startDate = new Date();

    if (period === 'daily') {
      // 14 hari terakhir
      startDate.setDate(now.getDate() - 13);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === 'weekly') {
      // 8 minggu terakhir
      startDate.setDate(now.getDate() - 55);
      startDate.setHours(0, 0, 0, 0);
    } else {
      // 12 bulan terakhir (menampilkan pola lonjakan musim wisuda)
      startDate.setMonth(now.getMonth() - 11, 1);
      startDate.setHours(0, 0, 0, 0);
    }

    const [ordersInPeriod, activeRentalsCount, allReturnedOrOverdueRentals] =
      await Promise.all([
        prisma.order.findMany({
          where: {
            order_date: { gte: startDate },
          },
          include: {
            user: { select: { name: true, phone: true } },
            payment: true,
            items: {
              include: {
                product: { include: { category: true } },
                variant: true,
              },
            },
          },
          orderBy: { order_date: 'asc' },
        }),
        prisma.rentalBooking.count({
          where: { status: { in: ['RESERVED', 'ACTIVE'] } },
        }),
        prisma.rentalBooking.findMany({
          select: {
            status: true,
            end_date: true,
          },
        }),
      ]);

    // 1. KPI: Total Pendapatan (hanya dari pembayaran BERHASIL) & Total Pesanan
    const paidOrders = ordersInPeriod.filter((o) => o.payment?.status === 'BERHASIL');
    const totalRevenue = paidOrders.reduce(
      (sum, o) => sum + Number(o.payment?.amount || o.total),
      0
    );
    const totalOrders = ordersInPeriod.length;

    // 2. KPI: Tingkat Keterlambatan Pengembalian Sewa (%)
    const todayZero = new Date();
    todayZero.setHours(0, 0, 0, 0);

    const totalCompletedOrActiveRentals = allReturnedOrOverdueRentals.length;
    const lateRentals = allReturnedOrOverdueRentals.filter((r) => {
      if (r.status === 'ACTIVE' || r.status === 'RESERVED') {
        const end = new Date(r.end_date);
        end.setHours(0, 0, 0, 0);
        return end < todayZero;
      }
      return false;
    }).length;

    const lateReturnRate =
      totalCompletedOrOverdueRentals > 0
        ? Number(((lateRentals / totalCompletedOrOverdueRentals) * 100).toFixed(1))
        : 0;

    // 3. Tren Pendapatan (Area/Line Chart)
    const trendMap = new Map<string, { label: string; pendapatan: number; pesanan: number }>();

    const formatBucketKey = (d: Date) => {
      if (period === 'daily') {
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      }
      if (period === 'weekly') {
        const firstDayOfWeek = new Date(d);
        firstDayOfWeek.setDate(d.getDate() - d.getDay());
        return `Mg ${firstDayOfWeek.toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
        })}`;
      }
      return d.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
    };

    // Inisialisasi bucket waktu agar grafik kontinu
    if (period === 'daily') {
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = formatBucketKey(d);
        trendMap.set(key, { label: key, pendapatan: 0, pesanan: 0 });
      }
    } else if (period === 'weekly') {
      for (let i = 7; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i * 7);
        const key = formatBucketKey(d);
        trendMap.set(key, { label: key, pendapatan: 0, pesanan: 0 });
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = formatBucketKey(d);
        trendMap.set(key, { label: key, pendapatan: 0, pesanan: 0 });
      }
    }

    for (const order of paidOrders) {
      const key = formatBucketKey(new Date(order.order_date));
      const existing = trendMap.get(key) || { label: key, pendapatan: 0, pesanan: 0 };
      existing.pendapatan += Number(order.payment?.amount || order.total);
      existing.pesanan += 1;
      trendMap.set(key, existing);
    }

    const revenueTrend = Array.from(trendMap.values());

    // 4. Distribusi Penjualan per Kategori & Top 5 Produk Terlaris
    const categorySalesMap = new Map<string, { name: string; value: number; qty: number }>();
    const productSalesMap = new Map<
      number,
      { name: string; product_type: string; qty: number; revenue: number }
    >();

    for (const order of paidOrders) {
      for (const item of order.items) {
        const catName = item.product.category.name;
        const itemRevenue = (Number(item.price) + Number(item.extra_cost)) * item.qty;

        const catEntry = categorySalesMap.get(catName) || {
          name: catName,
          value: 0,
          qty: 0,
        };
        catEntry.value += itemRevenue;
        catEntry.qty += item.qty;
        categorySalesMap.set(catName, catEntry);

        const prodEntry = productSalesMap.get(item.product_id) || {
          name: item.product.name,
          product_type: item.product.product_type,
          qty: 0,
          revenue: 0,
        };
        prodEntry.qty += item.qty;
        prodEntry.revenue += itemRevenue;
        productSalesMap.set(item.product_id, prodEntry);
      }
    }

    const categoryDistribution = Array.from(categorySalesMap.values()).sort(
      (a, b) => b.value - a.value
    );

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
      .slice(0, 5);

    // 5. Data Tabel Ringkasan Laporan Penjualan untuk Export CSV
    const salesReportRows = paidOrders.map((o) => ({
      invoice_number: o.invoice_number,
      order_date: o.order_date,
      customer_name: o.user.name,
      customer_phone: o.user.phone,
      items_summary: o.items
        .map(
          (i) =>
            `${i.product.name}${i.variant ? ` (${i.variant.size_or_type})` : ''} x${i.qty}`
        )
        .join('; '),
      shipping_cost: Number(o.shipping_cost),
      total_paid: Number(o.payment?.amount || o.total),
      payment_method: o.payment?.method || 'DOKU_QRIS',
      order_status: o.status,
    }));

    return NextResponse.json({
      kpi: {
        totalRevenue,
        totalOrders,
        activeRentalsCount,
        lateReturnRate,
        lateRentalsCount: lateRentals,
      },
      revenueTrend,
      categoryDistribution,
      topProducts,
      salesReportRows,
    });
  } catch (error) {
    console.error('Owner Analytics error:', error);
    return NextResponse.json(
      { error: 'Gagal memuat data analisis penjualan.' },
      { status: 500 }
    );
  }
}