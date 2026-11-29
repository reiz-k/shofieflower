import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { rentalReminderLink } from '@/lib/wa';

// Owner hanya memantau: daftar sewa yang harus kembali hari ini atau sudah terlambat.
export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OWNER') {
      return NextResponse.json({ error: 'Akses khusus owner.' }, { status: 403 });
    }

    const endOfToday = new Date();
    endOfToday.setUTCHours(23, 59, 59, 999);

    const bookings = await prisma.rentalBooking.findMany({
      where: { status: { in: ['RESERVED', 'ACTIVE'] }, end_date: { lte: endOfToday } },
      include: {
        variant: { include: { product: { select: { name: true } } } },
        order_item: { include: { order: { include: { user: { select: { name: true, phone: true } } } } } },
      },
      orderBy: { end_date: 'asc' },
    });

    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);

    return NextResponse.json({
      items: bookings.map((b) => {
        const order = b.order_item.order;
        const itemName = `${b.variant.product.name} (ukuran ${b.variant.size_or_type})`;
        return {
          booking_id: b.booking_id,
          item: itemName,
          customer: order.user.name,
          phone: order.user.phone,
          invoice: order.invoice_number,
          end_date: b.end_date.toISOString(),
          days_late: Math.max(0, Math.round((startOfToday.getTime() - b.end_date.getTime()) / 86400000)),
          status: b.status,
          reminder_url: rentalReminderLink({
            phone: order.user.phone,
            customerName: order.user.name,
            itemName,
            invoice: order.invoice_number,
            returnDate: b.end_date,
          }),
        };
      }),
    });
  } catch (error) {
    console.error('Owner rentals error:', error);
    return NextResponse.json({ error: 'Gagal memuat data sewa.' }, { status: 500 });
  }
}
