/** Ubah nomor HP Indonesia (08xx / 628xx / +628xx) ke format wa.me. */
export function toWaNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

export function rentalReminderLink(args: {
  phone: string;
  customerName: string;
  itemName: string;
  invoice: string;
  returnDate: Date;
}): string {
  const date = args.returnDate.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const message =
    `Halo Kak ${args.customerName},\n\n` +
    `Kami dari *ShofieFlower Pekanbaru* ingin mengingatkan jadwal pengembalian unit sewa:\n` +
    `• Item: *${args.itemName}*\n` +
    `• No. Invoice: ${args.invoice}\n` +
    `• Batas kembali: *${date}*\n\n` +
    `Mohon konfirmasi pengembaliannya ke toko kami di dekat Portal UIN Suska Riau ya Kak. Terima kasih!`;
  return `https://wa.me/${toWaNumber(args.phone)}?text=${encodeURIComponent(message)}`;
}
