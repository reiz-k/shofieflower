import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { toCsv } from '@/lib/csv';

const DAY = 24 * 60 * 60 * 1000;
const WIB = '+07:00';

function parseDay(value: string | null, fallback: Date): Date {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = new Date(`${value}T00:00:00${WIB}`);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return fallback;
}

const dayKey = (d: Date) => new Date(d.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OWNER') {
      return NextResponse.json({ error: 'Akses khusus owner.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const today = parseDay(dayKey(new Date()), new Date());
    const from = parseDay(searchParams.get('from'), new Date(today.getTime() - 29 * DAY));
    const toStart = parseDay(searchParams.get('to'), today);
    const toExclusive = new Date(toStart.getTime() + DAY);

    if (from >= toExclusive) {
      return NextResponse.json({ error: 'Tanggal awal harus sebelum tanggal akhir.' }, { status: 400 });
    }
    if (toExclusive.getTime() - from.getTime() > 366 * DAY) {
      return NextResponse.json({ error: 'Rentang laporan maksimal 1 tahun.' }, { status: 400 });
    }

    const orders = await prisma.order.findMany({
      where: {
        order_date: { gte: from, lt: toExclusive },
        payment: { is: { status: 'BERHASIL' } },
      },
      include: {
        user: { select: { name: true, phone: true } },
        payment: true,
        items: { include: { product: { select: { name: true } }, variant: { select: { size_or_type: true } } } },
      },
      orderBy: { order_date: 'asc' },
    });

    const rows = orders.map((o) => ({
      invoice_number: o.invoice_number,
      order_date: o.order_date.toISOString(),
      customer_name: o.user.name,
      customer_phone: o.user.phone,
      items_summary: o.items
        .map((i) => `${i.product.name}${i.variant ? ` (${i.variant.size_or_type})` : ''} x${i.qty}`)
        .join('; '),
      shipping_cost: Number(o.shipping_cost),
      total_paid: Number(o.payment?.amount ?? o.total),
      payment_method: o.payment?.method ?? '-',
      order_status: o.status,
    }));

    const summary = {
      orders: rows.length,
      revenue: rows.reduce((s, r) => s + r.total_paid, 0),
      shipping: rows.reduce((s, r) => s + r.shipping_cost, 0),
    };

    if (searchParams.get('format') === 'csv') {
      const csv = toCsv(
        ['No Invoice', 'Tanggal', 'Nama Pelanggan', 'No WhatsApp', 'Rincian Produk', 'Ongkos Kirim (Rp)', 'Total Dibayar (Rp)', 'Metode Bayar', 'Status Pesanan'],
        rows.map((r) => [
          r.invoice_number,
          dayKey(new Date(r.order_date)),
          r.customer_name,
          r.customer_phone,
          r.items_summary,
          r.shipping_cost,
          r.total_paid,
          r.payment_method,
          r.order_status,
        ])
      );
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="Laporan_ShofieFlower_${dayKey(from)}_sd_${dayKey(toStart)}.csv"`,
        },
      });
    }

    return NextResponse.json({ from: dayKey(from), to: dayKey(toStart), summary, rows });
  } catch (error) {
    console.error('Owner report error:', error);
    return NextResponse.json({ error: 'Gagal memuat laporan.' }, { status: 500 });
  }
}
