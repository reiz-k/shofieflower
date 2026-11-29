import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyDokuWebhookSignature } from '@/lib/doku';
import { getSession } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const clientId = req.headers.get('Client-Id') || '';
    const requestId = req.headers.get('Request-Id') || '';
    const requestTimestamp = req.headers.get('Request-Timestamp') || '';
    const incomingSignature = req.headers.get('Signature') || '';
    const secretKey = process.env.DOKU_SECRET_KEY || '';

    const data = JSON.parse(rawBody);
    const invoiceNumber: string | undefined = data?.order?.invoice_number;
    const transactionStatus: string | undefined = data?.transaction?.status;
    const isSandboxSimulation = data?.sandbox_simulate === true;

    if (!invoiceNumber) {
      return NextResponse.json({ error: 'Invoice number tidak ditemukan.' }, { status: 400 });
    }

    const isProduction = process.env.NODE_ENV === 'production';
    const simulationAllowed = !isProduction || process.env.ALLOW_PAYMENT_SIMULATION === 'true';
    const secretConfigured = Boolean(secretKey) && !secretKey.includes('XXXX');

    if (isSandboxSimulation) {
      // Simulasi bayar hanya untuk demo/sandbox, dan hanya oleh pemilik pesanan.
      if (!simulationAllowed) {
        return NextResponse.json({ error: 'Simulasi pembayaran dinonaktifkan.' }, { status: 403 });
      }
    } else {
      if (!secretConfigured && isProduction) {
        return NextResponse.json({ error: 'Webhook belum dikonfigurasi.' }, { status: 503 });
      }
      if (secretConfigured) {
        const isValid = verifyDokuWebhookSignature({
          clientId,
          requestId,
          requestTimestamp,
          requestTarget: '/api/payment/doku/webhook',
          rawBody,
          incomingSignature,
          secretKey,
        });

        if (!isValid) {
          return NextResponse.json({ error: 'Invalid Signature' }, { status: 401 });
        }
      }
    }

    const order = await prisma.order.findUnique({
      where: { invoice_number: invoiceNumber },
      include: {
        items: { include: { product: true, variant: true } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order tidak ditemukan.' }, { status: 404 });
    }

    if (isSandboxSimulation) {
      const session = await getSession();
      if (!session || Number(session.user_id) !== order.user_id) {
        return NextResponse.json({ error: 'Tidak berhak menyimulasikan pesanan ini.' }, { status: 403 });
      }
    }

    if (transactionStatus === 'SUCCESS' || isSandboxSimulation) {
      await prisma.$transaction(async (tx) => {
        await tx.payment.updateMany({
          where: { order_id: order.order_id, status: 'PENDING' },
          data: {
            status: 'BERHASIL',
            paid_at: new Date(),
          },
        });

        if (order.status === 'MENUNGGU_PEMBAYARAN') {
          await tx.order.update({
            where: { order_id: order.order_id },
            data: { status: 'DIPROSES' },
          });

          for (const item of order.items) {
            if (item.product.product_type === 'READY_STOCK') {
              if (item.variant_id) {
                await tx.productVariant.update({
                  where: { variant_id: item.variant_id },
                  data: { stock_qty: { decrement: item.qty } },
                });
              } else {
                await tx.product.update({
                  where: { product_id: item.product_id },
                  data: { stock_availability: { decrement: item.qty } },
                });
              }
            }
          }
        }
      });
    } else if (transactionStatus === 'FAILED' || transactionStatus === 'EXPIRED') {
      await prisma.$transaction(async (tx) => {
        await tx.payment.updateMany({
          where: { order_id: order.order_id, status: 'PENDING' },
          data: { status: transactionStatus === 'EXPIRED' ? 'EXPIRED' : 'GAGAL' },
        });

        await tx.order.update({
          where: { order_id: order.order_id },
          data: { status: 'DIBATALKAN' },
        });

        const orderItemIds = order.items.map((i) => i.order_item_id);
        await tx.rentalBooking.deleteMany({
          where: { order_item_id: { in: orderItemIds } },
        });
      });
    }

    return NextResponse.json({ message: 'Webhook processed successfully' });
  } catch (error) {
    console.error('DOKU Webhook error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}