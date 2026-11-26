import { NextResponse } from 'next/server';

// Titik Asal Toko: UIN Suska Riau Panam, Pekanbaru
const STORE_ORIGIN = {
  lat: 0.4665,
  lng: 101.3562,
  name: 'ShofieFlower Store (Area UIN Suska Riau, Panam, Pekanbaru)',
};

function calculateHaversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius bumi dalam km
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightDistance = R * c;

  // Faktor koreksi rute jalan Pekanbaru (1.25x)
  return straightDistance * 1.25;
}

export function computeShippingCost(destLat: number, destLng: number) {
  const roadDistanceKm = calculateHaversineDistanceKm(
    STORE_ORIGIN.lat,
    STORE_ORIGIN.lng,
    destLat,
    destLng
  );

  // Pembulatan jarak ke atas (minimal 1 km)
  const billedDistanceKm = Math.max(1, Math.ceil(roadDistanceKm));

  // Tarif: Rp8.000 untuk 3 km pertama, +Rp2.500 per km berikutnya
  const baseFee = 8000;
  const extraKm = Math.max(0, billedDistanceKm - 3);
  const shippingCost = baseFee + extraKm * 2500;

  return {
    origin: STORE_ORIGIN,
    rawDistanceKm: Number(roadDistanceKm.toFixed(2)),
    billedDistanceKm,
    shippingCost,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { lat, lng } = body;

    if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) {
      return NextResponse.json(
        { error: 'Koordinat lintang (lat) dan bujur (lng) tidak valid.' },
        { status: 400 }
      );
    }

    const result = computeShippingCost(lat, lng);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Shipping calculation error:', error);
    return NextResponse.json({ error: 'Gagal menghitung ongkos kirim.' }, { status: 500 });
  }
}