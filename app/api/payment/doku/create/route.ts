import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { generateDokuDigest, generateDokuSignature } from '@/lib/doku';

// DOKU menolak karakter khusus (mis. &) pada nama item, jadi dibersihkan dulu.
function cleanDokuText(text: string) {
  return text.replace(/[^a-zA-Z0-9 .,\-\/()]/g, ' ').replace(/\s+/g, ' ').trim() || 'Item';
}

function dokuErrorMessage(data: any) {
  const m = data?.error?.message;
  const detail = Array.isArray(m) ? m.join('; ') : typeof m === 'string' ? m : '';
  return detail ? `DOKU menolak tagihan: ${detail}` : 'Gagal terhubung ke DOKU Payment Gateway.';
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { order_id } = await req.json();
    const order = await prisma.order.findUnique({
      where: { order_id: Number(order_id) },
      include: {
        user: true,
        items: { include: { product: true } },
      },
    });

    if (!order || order.user_id !== Number(session.user_id)) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    if (order.status === 'MENUNGGU_KONFIRMASI') {
      return NextResponse.json(
        { error: 'Pesanan ini masih menunggu konfirmasi admin. Pembayaran dibuka setelah disetujui.' },
        { status: 400 }
      );
    }

    if (order.status !== 'MENUNGGU_PEMBAYARAN') {
      return NextResponse.json(
        { error: 'Pesanan ini sudah dibayar atau dibatalkan.' },
        { status: 400 }
      );
    }

    const totalAmount = Math.round(Number(order.total));
    const clientId = process.env.DOKU_CLIENT_ID || '';
    const secretKey = process.env.DOKU_SECRET_KEY || '';
    const dokuBaseUrl = process.env.DOKU_API_URL || 'https://api-sandbox.doku.com';
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    const requestTarget = '/checkout/v1/payment';
    const requestId = crypto.randomUUID();
    const requestTimestamp = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

    const payload = {
      order: {
        amount: totalAmount,
        invoice_number: order.invoice_number,
        currency: 'IDR',
        callback_url: `${appUrl}/orders/${order.order_id}/payment?status=success`,
        line_items: [
          ...order.items.map((item) => ({
            name: cleanDokuText(item.product.name).slice(0, 60),
            price: Math.round(Number(item.price) + Number(item.extra_cost)),
            quantity: item.qty,
          })),
          ...(Number(order.shipping_cost) > 0
            ? [
                {
                  name: `Ongkos Kirim Pekanbaru (${Number(order.distance_km || 1)} km)`,
                  price: Math.round(Number(order.shipping_cost)),
                  quantity: 1,
                },
              ]
            : []),
        ],
      },
      payment: {
        payment_due_date: 60,
        // Kosong = DOKU menampilkan semua channel yang aktif di akun (di Sandbox: Virtual Account).
        // Untuk membatasi, isi DOKU_PAYMENT_METHODS, mis. VIRTUAL_ACCOUNT_BCA,VIRTUAL_ACCOUNT_BRI
        ...(process.env.DOKU_PAYMENT_METHODS
          ? { payment_method_types: process.env.DOKU_PAYMENT_METHODS.split(',').map((m) => m.trim()).filter(Boolean) }
          : {}),
      },
      customer: {
        id: `CUST-${order.user_id}`,
        name: order.user.name,
        email: order.user.email,
        phone: order.user.phone,
      },
    };

    const rawBody = JSON.stringify(payload);
    let paymentUrl = '';
    let isSandboxMock = false;

    if (clientId && secretKey && !clientId.includes('XXXX')) {
      const digest = generateDokuDigest(rawBody);
      const signature = generateDokuSignature({
        clientId,
        requestId,
        requestTimestamp,
        requestTarget,
        digest,
        secretKey,
      });

      const dokuResponse = await fetch(`${dokuBaseUrl}${requestTarget}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Client-Id': clientId,
          'Request-Id': requestId,
          'Request-Timestamp': requestTimestamp,
          Signature: signature,
        },
        body: rawBody,
      });

      const dokuData = await dokuResponse.json();
      if (!dokuResponse.ok) {
        console.error('DOKU Sandbox API Error:', dokuData);
        return NextResponse.json(
          { error: dokuErrorMessage(dokuData) },
          { status: 502 }
        );
      }

      paymentUrl = dokuData?.response?.payment?.url || '';
    } else {
      isSandboxMock = true;
      paymentUrl = `${appUrl}/orders/${order.order_id}/payment?mode=qris_sandbox`;
    }

    const paymentRecord = await prisma.payment.upsert({
      where: { order_id: order.order_id },
      update: {
        doku_transaction_id: requestId,
        qris_url: paymentUrl,
        amount: totalAmount,
        status: 'PENDING',
      },
      create: {
        order_id: order.order_id,
        method: 'DOKU_QRIS',
        doku_transaction_id: requestId,
        qris_url: paymentUrl,
        amount: totalAmount,
        status: 'PENDING',
      },
    });

    return NextResponse.json({
      payment_id: paymentRecord.payment_id,
      invoice_number: order.invoice_number,
      amount: totalAmount,
      payment_url: paymentUrl,
      is_sandbox_mock: isSandboxMock,
    });
  } catch (error) {
    console.error('DOKU Create Payment error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat membuat tagihan DOKU.' },
      { status: 500 }
    );
  }
}