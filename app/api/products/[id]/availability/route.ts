import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { meetsMinRental, MIN_RENTAL_MESSAGE } from '@/lib/rental';

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    const { searchParams } = new URL(req.url);

    const variantIdParam = searchParams.get('variantId');
    const startParam = searchParams.get('start');
    const endParam = searchParams.get('end');

    if (!productId || !startParam || !endParam) {
      return NextResponse.json(
        { error: 'Parameter tanggal mulai dan selesai wajib diisi.' },
        { status: 400 }
      );
    }

    const requestedStart = new Date(`${startParam}T00:00:00.000Z`);
    const requestedEnd = new Date(`${endParam}T23:59:59.999Z`);

    if (isNaN(requestedStart.getTime()) || isNaN(requestedEnd.getTime())) {
      return NextResponse.json({ error: 'Format tanggal tidak valid.' }, { status: 400 });
    }

    if (requestedEnd < requestedStart) {
      return NextResponse.json(
        { error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.' },
        { status: 400 }
      );
    }

    if (!meetsMinRental(startParam, endParam)) {
      return NextResponse.json({ error: MIN_RENTAL_MESSAGE }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { product_id: productId },
      include: { variants: true },
    });

    if (!product) {
      return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 });
    }

    const selectedVariant = variantIdParam
      ? product.variants.find((v) => v.variant_id === Number(variantIdParam))
      : product.variants[0];

    if (!selectedVariant) {
      return NextResponse.json(
        { error: 'Varian ukuran sewa tidak ditemukan.' },
        { status: 404 }
      );
    }

    const totalPhysicalStock = selectedVariant.stock_qty;

    // Cek bentrok jadwal: (start_date <= requested_end) AND (laundry_until_date >= requested_start)
    const overlappingBookings = await prisma.rentalBooking.findMany({
      where: {
        variant_id: selectedVariant.variant_id,
        status: { in: ['RESERVED', 'ACTIVE', 'LAUNDRY'] },
        AND: [
          { start_date: { lte: requestedEnd } },
          { laundry_until_date: { gte: requestedStart } },
        ],
      },
    });

    const bookedCount = overlappingBookings.length;
    const availableStock = Math.max(0, totalPhysicalStock - bookedCount);

    const diffTime = Math.abs(
      new Date(`${endParam}T00:00:00.000Z`).getTime() -
        new Date(`${startParam}T00:00:00.000Z`).getTime()
    );
    const rentalDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1);

    return NextResponse.json({
      available: availableStock > 0,
      availableStock,
      totalPhysicalStock,
      bookedCount,
      rentalDays,
    });
  } catch (error) {
    console.error('Availability check error:', error);
    return NextResponse.json(
      { error: 'Gagal memeriksa ketersediaan jadwal sewa.' },
      { status: 500 }
    );
  }
}