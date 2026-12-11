/**
 * Aturan pesanan yang harus dikonfirmasi admin dulu sebelum customer boleh membayar.
 * Saat ini: pesanan yang melampirkan foto referensi (permintaan di luar pilihan standar).
 * Ubah fungsi ini bila ingin memperluas aturan, misalnya juga untuk catatan bebas.
 */
export function itemNeedsReview(item: { reference_image?: string | null }): boolean {
  return Boolean(item.reference_image);
}
