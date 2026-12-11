import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await context.params;
    const orderId = Number(id);
    const body = await req.json();
    const { status, courier, tracking_no, admin_note } = body;
    const note = typeof admin_note === 'string' ? admin_note.trim().slice(0, 255) : '';

    const VALID_STATUS = ['MENUNGGU_KONFIRMASI', 'MENUNGGU_PEMBAYARAN', 'DIPROSES', 'DIKIRIM', 'SELESAI', 'DIBATALKAN'];
    if (status !== undefined && !VALID_STATUS.includes(status)) {
      return NextResponse.json({ error: 'Status pesanan tidak valid.' }, { status: 400 });
    }
    if (!Number.isInteger(orderId)) {
      return NextResponse.json({ error: 'ID pesanan tidak valid.' }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { order_id: orderId },
      include: { payment: true, items: { include: { rental_booking: true } } },
    });

    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    if (order.status === 'DIBATALKAN') {
      return NextResponse.json({ error: 'Pesanan yang sudah dibatalkan tidak bisa diubah.' }, { status: 400 });
    }

    // Pesanan yang menunggu konfirmasi hanya bisa disetujui (lanjut bayar) atau ditolak (dibatalkan)
    if (
      order.status === 'MENUNGGU_KONFIRMASI' &&
      status &&
      status !== 'MENUNGGU_KONFIRMASI' &&
      status !== 'MENUNGGU_PEMBAYARAN' &&
      status !== 'DIBATALKAN'
    ) {
      return NextResponse.json(
        { error: 'Pesanan ini masih menunggu konfirmasi. Setujui atau tolak terlebih dahulu.' },
        { status: 400 }
      );
    }

    if (status === 'DIBATALKAN' && order.status === 'MENUNGGU_KONFIRMASI' && !note) {
      return NextResponse.json(
        { error: 'Isi alasan penolakan agar customer tahu kenapa pesanannya dibatalkan.' },
        { status: 400 }
      );
    }

    // Validasi Ketat UC-10: Tidak bisa diproses/dikirim jika payment belum BERHASIL
    if (
      status &&
      ['DIPROSES', 'DIKIRIM', 'SELESAI'].includes(status) &&
      order.payment?.status !== 'BERHASIL'
    ) {
      return NextResponse.json(
        {
          error:
            'Validasi Gagal: Status pesanan tidak dapat diubah ke DIPROSES/DIKIRIM karena status pembayaran belum BERHASIL.',
        },
        { status: 400 }
      );
    }

    if (status === 'DIKIRIM' && (!courier?.trim() || !tracking_no?.trim())) {
      return NextResponse.json(
        { error: 'Nama kurir dan nomor resi / kontak kurir wajib diisi sebelum mengubah status ke DIKIRIM.' },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      if (status) {
        await tx.order.update({
          where: { order_id: orderId },
          data: { status, ...(note ? { admin_note: note } : {}) },
        });

        // Pesanan dibatalkan: lepaskan jadwal sewa agar tanggalnya bisa dipesan orang lain
        if (status === 'DIBATALKAN') {
          const cancelIds = order.items
            .map((i) => i.rental_booking?.booking_id)
            .filter((bid): bid is number => Boolean(bid));
          if (cancelIds.length > 0) {
            await tx.rentalBooking.deleteMany({ where: { booking_id: { in: cancelIds } } });
          }
        }

        // Jika pesanan berisi barang sewa dan mulai DIKIRIM/SELESAI diserahkan ke penyewa, tandai booking menjadi ACTIVE
        if (status === 'DIKIRIM') {
          const bookingIds = order.items
            .map((i) => i.rental_booking?.booking_id)
            .filter((bid): bid is number => Boolean(bid));

          if (bookingIds.length > 0) {
            await tx.rentalBooking.updateMany({
              where: { booking_id: { in: bookingIds }, status: 'RESERVED' },
              data: { status: 'ACTIVE' },
            });
          }
        }
      }

      if (!status && note) {
        await tx.order.update({ where: { order_id: orderId }, data: { admin_note: note } });
      }

      if (courier && tracking_no) {
        await tx.shipment.upsert({
          where: { order_id: orderId },
          update: {
            courier: courier.trim(),
            tracking_no: tracking_no.trim(),
            shipped_date: new Date(),
          },
          create: {
            order_id: orderId,
            courier: courier.trim(),
            tracking_no: tracking_no.trim(),
            shipped_date: new Date(),
          },
        });
      }
    });

    return NextResponse.json({ message: 'Status pesanan & data pengiriman berhasil diperbarui.' });
  } catch (error) {
    console.error('PATCH Admin Order error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui pesanan.' }, { status: 500 });
  }
}