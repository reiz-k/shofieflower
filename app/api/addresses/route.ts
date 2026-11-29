import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

const MAX_ADDRESSES = 5;

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });

  const addresses = await prisma.address.findMany({
    where: { user_id: Number(session.user_id) },
    orderBy: [{ is_default: 'desc' }, { address_id: 'desc' }],
  });
  return NextResponse.json({ addresses });
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    const userId = Number(session.user_id);

    const body = await req.json();
    const label = String(body.label ?? '').trim();
    const recipient = String(body.recipient_name ?? '').trim();
    const phone = String(body.phone ?? '').trim();
    const address = String(body.address ?? '').trim();
    const lat = Number(body.lat);
    const lng = Number(body.lng);

    if (!label || !recipient || !phone || !address) {
      return NextResponse.json({ error: 'Label, nama penerima, WhatsApp, dan alamat wajib diisi.' }, { status: 400 });
    }
    if (label.length > 50 || recipient.length > 100 || phone.length > 20 || address.length > 500) {
      return NextResponse.json({ error: 'Salah satu isian terlalu panjang.' }, { status: 400 });
    }
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return NextResponse.json({ error: 'Titik lokasi tidak valid.' }, { status: 400 });
    }

    const count = await prisma.address.count({ where: { user_id: userId } });
    if (count >= MAX_ADDRESSES) {
      return NextResponse.json({ error: `Maksimal ${MAX_ADDRESSES} alamat tersimpan. Hapus salah satu dulu.` }, { status: 400 });
    }

    const makeDefault = body.is_default === true || count === 0;
    const created = await prisma.$transaction(async (tx) => {
      if (makeDefault) await tx.address.updateMany({ where: { user_id: userId }, data: { is_default: false } });
      return tx.address.create({
        data: { user_id: userId, label, recipient_name: recipient, phone, address, lat, lng, is_default: makeDefault },
      });
    });

    return NextResponse.json({ address: created }, { status: 201 });
  } catch (error) {
    console.error('POST address error:', error);
    return NextResponse.json({ error: 'Gagal menyimpan alamat.' }, { status: 500 });
  }
}
