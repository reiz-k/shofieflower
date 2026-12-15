import { STORE_ORIGIN } from './store-location';

export const FREE_SHIPPING_RADIUS_KM = 3;
export const BASE_SHIPPING_FEE = 5000;
export const RATE_PER_KM = 3000;

export interface ShippingCalculationResult {
  distanceKm: number;
  billedDistanceKm: number;
  shippingCost: number;
  isFreeShipping: boolean;
  freeReason: string | null;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
 lat2: number = STORE_ORIGIN.lat,
  lng2: number = STORE_ORIGIN.lng
): number {
  const R = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightKm = R * c;
  const roadFactor = 1.25;

  return Math.round(straightKm * roadFactor * 10) / 10;
}

export function isUinSuskaLocation(addressText?: string): boolean {
  if (!addressText) return false;
  return /uin\s*suska|sultan\s*syarif\s*kasim|panam\s*kampus\s*uin/i.test(addressText);
}

/**
 * Menghitung ongkos kirim:
 * - Jarak <= 3 km ATAU kawasan UIN Suska Riau => Rp 0 (Gratis)
 * - Jarak > 3 km => Dihitung penuh mulai dari jarak awal (0 km)
 */
export async function computeShippingCost(
  destLat: number,
  destLng: number,
  addressText?: string
): Promise<ShippingCalculationResult> {
  const distanceKm = calculateDistanceKm(destLat, destLng);
  const uinArea = isUinSuskaLocation(addressText);
  const withinFreeRadius = distanceKm <= FREE_SHIPPING_RADIUS_KM;

  if (uinArea || withinFreeRadius) {
    return {
      distanceKm,
      billedDistanceKm: distanceKm,
      shippingCost: 0,
      isFreeShipping: true,
      freeReason: uinArea
        ? 'Gratis Ongkir Khusus Area UIN Suska Riau'
        : `Gratis Ongkir Radius ≤ ${FREE_SHIPPING_RADIUS_KM} km`,
    };
  }

  // Lebih dari 3 km: ongkir dihitung penuh mulai dari jarak awal (0 km)
  const billedDistanceKm = Math.ceil(distanceKm);
  const rawCost = BASE_SHIPPING_FEE + billedDistanceKm * RATE_PER_KM;
  const shippingCost = Math.round(rawCost / 1000) * 1000;

  return {
    distanceKm,
    billedDistanceKm,
    shippingCost,
    isFreeShipping: false,
    freeReason: null,
  };
}