'use client';

import { useState } from 'react';
import { Flower2 } from 'lucide-react';

/**
 * <img> dengan cadangan: bila file belum ada atau gagal dimuat, tampil kotak
 * halus dengan ikon bunga, bukan ikon gambar rusak bawaan browser.
 */
export default function FallbackImage({
  src,
  alt,
  className = '',
  fallbackClassName = '',
  loading,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  loading?: 'lazy' | 'eager';
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-gradient-to-br from-[#E8F0EC] to-[#FCEEF2] text-[#1E463A]/35 ${className} ${fallbackClassName}`}
      >
        <Flower2 className="w-1/3 h-1/3 max-w-12 max-h-12" aria-hidden />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} loading={loading} onError={() => setFailedSrc(src)} />
  );
}
