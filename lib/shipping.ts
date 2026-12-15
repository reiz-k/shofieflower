/**
 * Hitung jarak antar toko dan tujuan lewat jalan (rute kendaraan), bukan garis lurus.
 * Memakai layanan rute OSRM (OpenStreetMap). Bila layanan tidak tersedia, jatuh ke perkiraan
 * garis lurus x 1,25 supaya checkout tetap bisa berjalan.
 */

import { STORE_ORIGIN } from '@/lib/store-location';

export { STORE_ORIGIN };

// Server publik gratis. Untuk lalu lintas besar, jalankan OSRM sendiri dan isi OSRM_BASE_URL.
const OSRM_BASE_URL = (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/$/, '');
const OSRM_TIMEOUT_MS = 6000;

export type RoutePoint = [number, number];

export interface ShippingResult {
  origin: typeof STORE_ORIGIN;
  rawDistanceKm: number;
  billedDistanceKm: number;
  shippingCost: number;
  /** "road" = jarak rute jalan dari OSRM, "estimate" = perkiraan garis lurus. */
  source: 'road' | 'estimate';
  durationMin: number | null;
  /** Titik-titik jalur [lat, lng] untuk digambar di peta; kosong bila perkiraan. */
  route: RoutePoint[];
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const FREE_SHIPPING_KM = 3;
export const SHIPPING_PER_KM = 2500;

/** Tarif: gratis sampai 3 km (termasuk area kampus UIN Suska). Di atas 3 km, hanya selisihnya yang dikenai Rp2.500 per km (dibulatkan ke atas). */
export function priceForDistance(distanceKm: number) {
  const billedDistanceKm = Math.max(1, Math.ceil(distanceKm));
  const extraKm = distanceKm <= FREE_SHIPPING_KM ? 0 : billedDistanceKm - FREE_SHIPPING_KM;
  return { billedDistanceKm, shippingCost: extraKm * SHIPPING_PER_KM };
}

// Cache singkat agar harga yang ditampilkan saat checkout sama dengan harga saat pesanan dibuat,
// dan agar server OSRM publik tidak dibebani permintaan berulang.
const CACHE_TTL_MS = 30 * 60 * 1000;
const cache = new Map<string, { at: number; value: { km: number; min: number; route: RoutePoint[] } }>();

async function fetchRoadRoute(destLat: number, destLng: number) {
  const key = `${destLat.toFixed(4)},${destLng.toFixed(4)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;

  const url =
    `${OSRM_BASE_URL}/route/v1/driving/` +
    `${STORE_ORIGIN.lng},${STORE_ORIGIN.lat};${destLng},${destLat}` +
    `?overview=simplified&geometries=geojson&alternatives=false&steps=false`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(OSRM_TIMEOUT_MS),
    headers: { 'User-Agent': 'ShofieFlower/1.0 (tugas kuliah UIN Suska Riau)' },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);

  const data = (await res.json()) as {
    code?: string;
    routes?: Array<{ distance?: number; duration?: number; geometry?: { coordinates?: [number, number][] } }>;
  };
  const r = data.routes?.[0];
  if (data.code !== 'Ok' || !r || typeof r.distance !== 'number') throw new Error('OSRM tanpa rute');

  const route: RoutePoint[] = (r.geometry?.coordinates ?? []).map(([lng, lat]) => [lat, lng]);
  const value = { km: r.distance / 1000, min: Math.round((r.duration ?? 0) / 60), route };

  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), value });
  return value;
}

export async function computeShippingCost(destLat: number, destLng: number): Promise<ShippingResult> {
  try {
    const road = await fetchRoadRoute(destLat, destLng);
    const { billedDistanceKm, shippingCost } = priceForDistance(road.km);
    return {
      origin: STORE_ORIGIN,
      rawDistanceKm: Number(road.km.toFixed(2)),
      billedDistanceKm,
      shippingCost,
      source: 'road',
      durationMin: road.min,
      route: road.route,
    };
  } catch (error) {
    console.warn('Rute jalan tidak tersedia, memakai perkiraan garis lurus:', error);
    const km = haversineKm(STORE_ORIGIN.lat, STORE_ORIGIN.lng, destLat, destLng) * 1.25;
    const { billedDistanceKm, shippingCost } = priceForDistance(km);
    return {
      origin: STORE_ORIGIN,
      rawDistanceKm: Number(km.toFixed(2)),
      billedDistanceKm,
      shippingCost,
      source: 'estimate',
      durationMin: null,
      route: [],
    };
  }
}
