import { NextResponse } from 'next/server';
import { computeShippingCost } from '@/lib/shipping';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { lat, lng } = body;

    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180
    ) {
      return NextResponse.json(
        { error: 'Koordinat lintang (lat) dan bujur (lng) tidak valid.' },
        { status: 400 }
      );
    }

    const result = await computeShippingCost(lat, lng);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Shipping calculation error:', error);
    return NextResponse.json({ error: 'Gagal menghitung ongkos kirim.' }, { status: 500 });
  }
}