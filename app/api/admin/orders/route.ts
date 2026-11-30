import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get('status');

    const orders = await prisma.order.findMany({
      where:
        statusFilter && statusFilter !== 'ALL'
          ? {
              status: statusFilter as
                | 'MENUNGGU_KONFIRMASI'
                | 'MENUNGGU_PEMBAYARAN'
                | 'DIPROSES'
                | 'DIKIRIM'
                | 'SELESAI'
                | 'DIBATALKAN',
            }
          : undefined,
      include: {
        user: { select: { name: true, email: true, phone: true } },
        items: {
          include: {
            product: { select: { name: true, product_type: true, image: true } },
            variant: { select: { size_or_type: true } },
          },
        },
        payment: true,
        shipment: true,
      },
      orderBy: { order_date: 'desc' },
    });

    const formatted = orders.map((o) => ({
      ...o,
      distance_km: Number(o.distance_km),
      shipping_cost: Number(o.shipping_cost),
      total: Number(o.total),
      items: o.items.map((item) => ({
        ...item,
        price: Number(item.price),
        extra_cost: Number(item.extra_cost),
      })),
      payment: o.payment
        ? { ...o.payment, amount: Number(o.payment.amount) }
        : null,
    }));

    return NextResponse.json({ orders: formatted });
  } catch (error) {
    console.error('GET Admin Orders error:', error);
    return NextResponse.json({ error: 'Gagal memuat data pesanan.' }, { status: 500 });
  }
}