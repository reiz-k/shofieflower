'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  CalendarClock,
  MessageCircle,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react';

interface RentalBookingItem {
  booking_id: number;
  start_date: string;
  end_date: string;
  laundry_until_date: string;
  status: 'RESERVED' | 'ACTIVE' | 'LAUNDRY' | 'RETURNED';
  variant: {
    size_or_type: string;
    product: { name: string; image: string };
  };
  order_item: {
    order: {
      invoice_number: string;
      user: { name: string; phone: string };
    };
  };
}

export default function AdminRentalsPage() {
  const [bookings, setBookings] = useState<RentalBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchBookings = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/rentals');
      const data = await res.json();
      setBookings(data.bookings || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatusChange = async (
    bookingId: number,
    newStatus: RentalBookingItem['status']
  ) => {
    setUpdatingId(bookingId);
    try {
      const res = await fetch(`/api/admin/rentals/${bookingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        await fetchBookings();
      }
    } finally {
      setUpdatingId(null);
    }
  };

  // Format nomor HP Indonesia ke format internasional 628xxx untuk link wa.me
  const buildWhatsAppLink = (booking: RentalBookingItem) => {
    const rawPhone = booking.order_item.order.user.phone.replace(/\D/g, '');
    const waPhone = rawPhone.startsWith('0')
      ? `62${rawPhone.slice(1)}`
      : rawPhone.startsWith('62')
      ? rawPhone
      : `62${rawPhone}`;

    const customerName = booking.order_item.order.user.name;
    const itemName = `${booking.variant.product.name} (Ukuran ${booking.variant.size_or_type})`;
    const returnDate = new Date(booking.end_date).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const message =
      `Halo Kak ${customerName},\n\n` +
      `Kami dari *ShofieFlower Pekanbaru* ingin mengingatkan jadwal pengembalian unit sewa:\n` +
      `• Item: *${itemName}*\n` +
      `• No. Invoice: ${booking.order_item.order.invoice_number}\n` +
      `• Batas Kembali: *${returnDate}*\n\n` +
      `Mohon konfirmasinya ya Kak untuk pengembalian ke toko kami di area UIN Suska Riau Panam agar unit dapat segera masuk proses sterilisasi & laundry. Terima kasih banyak Kak!`;

    return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isDueOrOverdue = (booking: RentalBookingItem) => {
    if (booking.status !== 'ACTIVE' && booking.status !== 'RESERVED') return false;
    const endDate = new Date(booking.end_date);
    endDate.setHours(0, 0, 0, 0);
    return endDate <= today;
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#1E463A]">
          Monitoring Sewa & Jatuh Tempo
        </h1>
        <p className="text-sm text-[#1E463A]/70 mt-1">
          Pantau unit jas, toga, dan papan bunga yang sedang disewa, jatuh tempo hari ini,
          serta masa sterilisasi laundry (+1 hari).
        </p>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#1E463A]/12 p-12 text-center">
          <CalendarClock className="w-10 h-10 text-[#D96B8A] mx-auto mb-3" />
          <p className="font-serif text-xl font-bold text-[#1E463A]">
            Belum Ada Jadwal Penyewaan
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {bookings.map((b) => {
            const overdue = isDueOrOverdue(b);
            return (
              <div
                key={b.booking_id}
                className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  overdue ? 'border-amber-400 bg-amber-50/30' : 'border-[#1E463A]/12'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1E463A]/65">
                      {b.order_item.order.invoice_number}
                    </span>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        b.status === 'ACTIVE'
                          ? 'bg-blue-100 text-blue-800'
                          : b.status === 'LAUNDRY'
                          ? 'bg-purple-100 text-purple-800'
                          : b.status === 'RETURNED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {b.status}
                    </span>

                    {overdue && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-white">
                        <AlertTriangle className="w-3 h-3" />
                        Jatuh Tempo / Terlambat Kembali
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif text-lg font-bold text-[#1E463A]">
                    {b.variant.product.name} — Ukuran {b.variant.size_or_type}
                  </h3>

                  <p className="text-xs text-[#1E463A]/80">
                    Penyewa: <strong>{b.order_item.order.user.name}</strong> (
                    {b.order_item.order.user.phone})
                  </p>

                  <div className="flex flex-wrap gap-3 text-xs pt-1">
                    <span className="px-2.5 py-1 rounded-lg bg-[#FAF8F5] border border-[#1E463A]/10">
                      Sewa: <strong>{formatDate(b.start_date)}</strong> s/d{' '}
                      <strong>{formatDate(b.end_date)}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#D96B8A]/10 text-[#D96B8A] font-medium">
                      Terkunci Laundry s/d: <strong>{formatDate(b.laundry_until_date)}</strong>
                    </span>
                  </div>
                </div>

                {/* Tombol Aksi Operasional Sewa */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {(b.status === 'ACTIVE' || b.status === 'RESERVED') && (
                    <>
                      <a
                        href={buildWhatsAppLink(b)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Kirim Pengingat WhatsApp
                      </a>

                      <button
                        type="button"
                        disabled={updatingId === b.booking_id}
                        onClick={() => handleStatusChange(b.booking_id, 'LAUNDRY')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D96B8A] hover:bg-[#c85a79] text-white text-xs font-semibold transition-colors"
                      >
                        <Sparkles className="w-4 h-4" />
                        Tandai Sudah Kembali & Masuk Laundry
                      </button>
                    </>
                  )}

                  {b.status === 'LAUNDRY' && (
                    <button
                      type="button"
                      disabled={updatingId === b.booking_id}
                      onClick={() => handleStatusChange(b.booking_id, 'RETURNED')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1E463A] hover:bg-[#16352c] text-white text-xs font-semibold transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Selesai Laundry (Siap Disewa Lagi)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}