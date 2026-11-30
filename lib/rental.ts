/** Aturan sewa global: tanggal selesai minimal H+3 dari tanggal mulai, berlaku untuk semua produk sewa. */
export const MIN_RENTAL_GAP_DAYS = 3;

export const MIN_RENTAL_MESSAGE = `Minimal masa sewa ${MIN_RENTAL_GAP_DAYS} hari: tanggal selesai paling cepat ${MIN_RENTAL_GAP_DAYS} hari setelah tanggal mulai.`;

/** Tambah n hari pada tanggal "YYYY-MM-DD" (zona UTC, tanpa pergeseran zona waktu). */
export function addDaysStr(dateStr: string, n: number): string {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Selisih hari kalender antara dua tanggal "YYYY-MM-DD"; NaN bila format salah. */
export function dayGap(startStr: string, endStr: string): number {
  const s = new Date(`${startStr.slice(0, 10)}T00:00:00.000Z`).getTime();
  const e = new Date(`${endStr.slice(0, 10)}T00:00:00.000Z`).getTime();
  return Math.round((e - s) / 86400000);
}

export function meetsMinRental(startStr: string, endStr: string): boolean {
  return dayGap(startStr, endStr) >= MIN_RENTAL_GAP_DAYS;
}
