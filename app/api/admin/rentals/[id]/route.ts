import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await context.params;
    const { status } = await req.json();

    if (!['RESERVED', 'ACTIVE', 'LAUNDRY', 'RETURNED'].includes(status)) {
      return NextResponse.json({ error: 'Status sewa tidak valid.' }, { status: 400 });
    }

    const updated = await prisma.rentalBooking.update({
      where: { booking_id: Number(id) },
      data: { status },
    });

    return NextResponse.json({
      message: 'Status unit sewa berhasil diperbarui.',
      booking: updated,
    });
  } catch (error) {
    console.error('PATCH Admin Rental error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui status sewa.' }, { status: 500 });
  }
}