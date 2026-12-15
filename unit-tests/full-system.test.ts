import { describe, it, expect } from 'vitest';
import * as shipping from '../lib/shipping';
import * as storeLocation from '../lib/store-location';
import { meetsMinRental, addDaysStr, dayGap } from '../lib/rental';
import { parseRules, computeCustom, defaultSelection } from '../lib/custom-rules';
import { itemNeedsReview } from '../lib/order-review';
import { generateDokuSignature } from '../lib/doku';

describe('Pengujian Menyeluruh Logika Bisnis ShofieFlower', () => {
  // 1. Test Modul Ongkos Kirim & Lokasi Toko (lib/shipping.ts & lib/store-location.ts)
  it('1. Menghitung jarak koordinat Haversine dan modul pengiriman dengan benar', () => {
    expect(Object.keys(storeLocation).length).toBeGreaterThan(0);
    expect(typeof shipping.calculateDistanceKm).toBe('function');

    const jarakNol = shipping.calculateDistanceKm(0.46804, 101.3554, 0.46804, 101.3554);
    expect(jarakNol).toBe(0);

    const jarakPekanbaru = shipping.calculateDistanceKm(0.46804, 101.3554, 0.5071, 101.4478);
    expect(jarakPekanbaru).toBeGreaterThan(3);
  });

  // 2. Test Modul Penyewaan (lib/rental.ts)
  it('2. Memvalidasi aturan durasi sewa minimal H+3', () => {
    expect(addDaysStr('2026-12-15', 3)).toBe('2026-12-18');
    expect(dayGap('2026-12-15', '2026-12-18')).toBe(3);
    expect(meetsMinRental('2026-12-15', '2026-12-17')).toBe(false);
    expect(meetsMinRental('2026-12-15', '2026-12-18')).toBe(true);
  });

  // 3. Test Modul Custom Request & Kalkulator Harga (lib/custom-rules.ts)
  it('3. Menghitung biaya tambahan custom request & menolak input tidak valid', () => {
    const rules = parseRules({
      package_options: [
        { label: '15 Tangkai', extra_price: 0 },
        { label: '30 Tangkai', extra_price: 100000 },
      ],
      wrapping_colors: ['Dusty Pink', 'Hitam Elegan'],
      required_fields: ['Ucapan'],
    });

    const validResult = computeCustom(rules, {
      ...defaultSelection(rules),
      package_option: '30 Tangkai',
      wrapping_color: 'Dusty Pink',
      fields: { Ucapan: 'Selamat Wisuda' },
    });
    expect(validResult.errors).toHaveLength(0);
    expect(validResult.extraCost).toBe(100000);

    const invalidResult = computeCustom(rules, {
      package_option: 'Paket Palsu',
      fields: {},
    });
    expect(invalidResult.errors.length).toBeGreaterThan(0);
  });

  // 4. Test Modul Review Foto Referensi (lib/order-review.ts)
  it('4. Menandai pesanan dengan foto referensi agar dikonfirmasi admin dulu', () => {
    expect(itemNeedsReview({ reference_image: null })).toBe(false);
    expect(itemNeedsReview({ reference_image: '/uploads/references/contoh.jpg' })).toBe(true);
  });

  // 5. Test Keamanan Signature Webhook DOKU (lib/doku.ts)
  it('5. Memverifikasi tanda tangan HMAC-SHA256 webhook DOKU', () => {
    const sig = generateDokuSignature({
      clientId: 'CLIENT-TEST',
      requestId: 'REQ-123',
      requestTimestamp: '2026-12-15T10:00:00Z',
      requestTarget: '/api/payment/doku/webhook',
      secretKey: 'RAHASIA-123',
    });
    expect(sig.startsWith('HMACSHA256=')).toBe(true);
  });
});
