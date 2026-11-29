'use client';

import { useEffect, useState } from 'react';
import { CalendarCheck, Loader2, MessageCircle } from 'lucide-react';

interface DueItem {
  booking_id: number;
  item: string;
  customer: string;
  invoice: string;
  end_date: string;
  days_late: number;
  status: 'RESERVED' | 'ACTIVE';
  reminder_url: string;
}

export default function OwnerDueRentalsClient() {
  const [items, setItems] = useState<DueItem[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/owner/rentals')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat data.');
        setItems(data.items);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#1E463A]">Sewa jatuh tempo</h1>
        <p className="text-sm text-[#1E463A]/70 mt-1">
          Unit yang harus kembali hari ini atau sudah terlambat. Tombol WhatsApp membuka pesan pengingat yang
          sudah terisi. Perubahan status sewa dilakukan admin.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
          {error}
        </p>
      )}

      {!items && !error ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" aria-label="Memuat" />
        </div>
      ) : items && items.length === 0 ? (
        <div className="bg-white border border-[#E6E2DC] rounded-2xl p-12 text-center">
          <CalendarCheck className="w-9 h-9 text-[#1E463A] mx-auto mb-3" aria-hidden />
          <p className="font-serif text-xl font-bold">Tidak ada sewa yang jatuh tempo</p>
          <p className="text-sm text-[#1E463A]/70 mt-1">Semua unit aman sampai hari ini.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items?.map((it) => (
            <li
              key={it.booking_id}
              className="bg-white border border-[#E6E2DC] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <p className="font-semibold">{it.item}</p>
                <p className="text-sm text-[#1E463A]/70">
                  {it.customer} · {it.invoice}
                </p>
                <p className={`text-sm mt-1 font-medium ${it.days_late > 0 ? 'text-red-600' : 'text-[#B04161]'}`}>
                  {it.days_late > 0
                    ? `Terlambat ${it.days_late} hari`
                    : 'Jatuh tempo hari ini'}{' '}
                  ({new Date(it.end_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })})
                </p>
              </div>
              <a
                href={it.reminder_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E463A] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#15332A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96B8A]"
              >
                <MessageCircle className="w-4 h-4" aria-hidden /> Kirim pengingat
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
