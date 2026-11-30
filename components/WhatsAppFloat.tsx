import { MessageCircle } from 'lucide-react';

// Ubah nomor owner di sini. Format internasional tanpa tanda + atau spasi (62 = Indonesia).
const OWNER_WA_NUMBER = '6285375550650';
const DEFAULT_MESSAGE = 'Halo Admin ShofieFlower, saya ingin bertanya tentang produk...';

export default function WhatsAppFloat() {
  const href = `https://wa.me/${OWNER_WA_NUMBER}?text=${encodeURIComponent(DEFAULT_MESSAGE)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat owner ShofieFlower lewat WhatsApp"
      className="group fixed bottom-5 left-5 z-50 flex items-center gap-0 rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 hover:bg-[#1EBE5A] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E463A]"
    >
      <span className="flex h-14 w-14 items-center justify-center">
        <MessageCircle className="h-7 w-7" aria-hidden />
      </span>
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-semibold opacity-0 transition-all duration-200 group-hover:max-w-40 group-hover:pr-5 group-hover:opacity-100 group-focus-visible:max-w-40 group-focus-visible:pr-5 group-focus-visible:opacity-100">
        Chat Owner
      </span>
    </a>
  );
}
