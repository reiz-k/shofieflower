/**
 * Aturan pesanan yang harus dikonfirmasi admin dulu sebelum customer boleh membayar.
 * Dicek admin: barang custom, pesanan dengan foto referensi, pre-order, dan barang sewa
 * (bahan atau unit fisiknya perlu dipastikan ada). Pesanan katalog ready stock biasa
 * langsung bisa dibayar karena stoknya sudah diperiksa otomatis oleh sistem.
 * Ubah fungsi ini bila ingin memperluas atau mempersempit aturan.
 */
export function itemNeedsReview(item: {
  reference_image?: string | null;
  is_custom?: boolean;
  is_rental?: boolean;
  is_preorder?: boolean;
}): boolean {
  return Boolean(item.reference_image || item.is_custom || item.is_rental || item.is_preorder);
}