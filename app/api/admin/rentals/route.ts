import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const bookings = await prisma.rentalBooking.findMany({
      include: {
        variant: {
          include: {
            product: { select: { name: true, image: true } },
          },
        },
        order_item: {
          include: {
            order: {
              include: {
                user: { select: { name: true, phone: true, email: true } },
              },
            },
          },
        },
      },
      orderBy: [{ end_date: 'asc' }, { booking_id: 'desc' }],
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('GET Admin Rentals error:', error);
    return NextResponse.json({ error: 'Gagal memuat jadwal sewa.' }, { status: 500 });
  }
}