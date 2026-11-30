'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';

/**
 * Upload foto referensi (opsional). Foto langsung diunggah ke server saat dipilih,
 * lalu hasilnya (URL) dikirim ke keranjang bersama pesanan.
 */
export default function ReferenceUpload({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);

    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar (JPG, PNG, atau WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran gambar maksimal 5 MB.');
      return;
    }

    // Preview langsung dari file lokal sebelum unggahan selesai
    const objectUrl = URL.createObjectURL(file);
    setLocalPreview(objectUrl);
    setUploading(true);

    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload/reference', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal mengunggah foto.');
        setLocalPreview(null);
        onChange(null);
      } else {
        onChange(data.url);
      }
    } catch {
      setError('Terjadi kesalahan koneksi saat mengunggah.');
      setLocalPreview(null);
      onChange(null);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const clear = () => {
    setLocalPreview(null);
    setError(null);
    onChange(null);
  };

  const preview = localPreview || value;

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
      <label htmlFor="reference-image" className="block text-sm font-semibold text-[#1E463A] mb-1">
        Upload Foto Referensi (Opsional)
      </label>
      <p className="text-xs text-[#7D8C87] mb-3">
        Punya contoh model buket yang diinginkan? Unggah fotonya (JPG, PNG, WEBP, maks. 5 MB).
      </p>

      <input
        ref={inputRef}
        id="reference-image"
        type="file"
        accept="image/*"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="block w-full text-sm text-[#1E463A] file:mr-3 file:rounded-xl file:border-0 file:bg-[#1E463A] file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-[#16362D] cursor-pointer"
      />

      {uploading && (
        <p className="mt-3 flex items-center gap-2 text-xs text-[#1E463A]/70">
          <Loader2 className="w-4 h-4 animate-spin text-[#D96B8A]" aria-hidden /> Mengunggah foto...
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {error}
        </p>
      )}

      {preview && (
        <div className="mt-4 flex items-start gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Pratinjau foto referensi"
            className="w-24 h-24 rounded-xl object-cover border border-[#E6E2DC]"
          />
          <button
            type="button"
            onClick={clear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E2DC] px-3 py-1.5 text-xs font-medium text-[#1E463A] hover:border-[#D96B8A] hover:text-[#B04161]"
          >
            <X className="w-3.5 h-3.5" aria-hidden /> Hapus foto
          </button>
        </div>
      )}

      {!preview && !uploading && (
        <p className="mt-3 flex items-center gap-2 text-xs text-[#7D8C87]">
          <ImagePlus className="w-4 h-4" aria-hidden /> Belum ada foto dipilih.
        </p>
      )}
    </div>
  );
}
