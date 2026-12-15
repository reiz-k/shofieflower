import { NextResponse } from 'next/server';
import { computeShippingCost } from '@/lib/shipping';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const lat = Number(body.lat ?? body.dest_lat ?? body.latitude);
    const lng = Number(body.lng ?? body.dest_lng ?? body.longitude);
    const address = String(body.address ?? body.delivery_address ?? body.addressText ?? '');

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return NextResponse.json({ error: 'Koordinat lokasi tidak valid.' }, { status: 400 });
    }

    const result = await computeShippingCost(lat, lng, address);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Shipping calculate error:', error);
    return NextResponse.json({ error: 'Gagal menghitung ongkos kirim.' }, { status: 500 });
  }
}