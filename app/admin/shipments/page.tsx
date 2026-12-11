'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Loader2, PackageCheck, Truck } from 'lucide-react';

interface ShipOrder {
  order_id: number;
  invoice_number: string;
  shipping_address: string;
  status: 'MENUNGGU_KONFIRMASI' | 'MENUNGGU_PEMBAYARAN' | 'DIPROSES' | 'DIKIRIM' | 'SELESAI' | 'DIBATALKAN';
  user: { name: string; phone: string };
  items: Array<{ qty: number; product: { name: string } }>;
  payment: { status: string } | null;
  shipment: { courier: string; tracking_no: string } | null;
}

const DEFAULT_COURIER = 'Kurir internal ShofieFlower';

function ShipmentCard({ order, onDone }: { order: ShipOrder; onDone: () => void }) {
  const [courier, setCourier] = useState(order.shipment?.courier ?? DEFAULT_COURIER);
  const [tracking, setTracking] = useState(order.shipment?.tracking_no ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const shipped = order.status === 'DIKIRIM';
  const isPickup = order.shipping_address.startsWith('[PICKUP');

  const patch = async (body: Record<string, string>) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/orders/${order.order_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'Gagal menyimpan.');
      else onDone();
    } catch {
      setError('Koneksi terputus. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const ready = courier.trim() && tracking.trim();
  const inputCls =
    'w-full rounded-xl border border-[#E6E2DC] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1E463A]';

  return (
    <li className="bg-white border border-[#E6E2DC] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{order.invoice_number}</p>
          <p className="text-sm text-[#1E463A]/70">
            {order.user.name} · {order.user.phone}
          </p>
        </div>
        <span
          className={`text-xs font-semibold rounded-full px-3 py-1 ${
            isPickup ? 'bg-[#E8F0EC] text-[#1E463A]' : 'bg-[#FCEEF2] text-[#B04161]'
          }`}
        >
          {isPickup ? 'Ambil di toko' : 'Diantar'}
        </span>
      </div>

      <p className="text-sm text-[#1E463A]/80">{order.items.map((i) => `${i.product.name} ×${i.qty}`).join(', ')}</p>
      <p className="text-sm text-[#1E463A]/80 break-words">{order.shipping_address}</p>

      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm font-medium">
          <span className="block mb-1.5">Kurir</span>
          <input value={courier} onChange={(e) => setCourier(e.target.value)} className={inputCls} />
        </label>
        <label className="text-sm font-medium">
          <span className="block mb-1.5">Nomor resi atau kontak kurir</span>
          <input value={tracking} onChange={(e) => setTracking(e.target.value)} className={inputCls} />
        </label>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        {shipped ? (
          <>
            <button
              type="button"
              disabled={busy || !ready}
              onClick={() => patch({ courier, tracking_no: tracking })}
              className="rounded-xl border border-[#1E463A] text-[#1E463A] px-4 py-2.5 text-sm font-semibold hover:bg-[#E8F0EC] disabled:opacity-50"
            >
              Simpan perubahan resi
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => patch({ status: 'SELESAI' })}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E463A] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#15332A] disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden /> Tandai selesai
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={busy || !ready}
            onClick={() => patch({ status: 'DIKIRIM', courier, tracking_no: tracking })}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E463A] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#15332A] disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> : <Truck className="w-4 h-4" aria-hidden />}
            Tandai dikirim
          </button>
        )}
      </div>
    </li>
  );
}

export default function AdminShipmentsPage() {
  const [orders, setOrders] = useState<ShipOrder[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/orders');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat pesanan.');
      setOrders(
        (data.orders as ShipOrder[]).filter(
          (o) => (o.status === 'DIPROSES' || o.status === 'DIKIRIM') && o.payment?.status === 'BERHASIL'
        )
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toShip = orders?.filter((o) => o.status === 'DIPROSES') ?? [];
  const shipped = orders?.filter((o) => o.status === 'DIKIRIM') ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#1E463A]">Pengiriman & resi</h1>
        <p className="text-sm text-[#1E463A]/70 mt-1">
          Pesanan yang sudah dibayar. Isi kurir dan resi lalu tandai dikirim. Unit sewa otomatis berstatus aktif
          saat pesanan dikirim.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
          {error}
        </p>
      )}

      {!orders && !error ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" aria-label="Memuat" />
        </div>
      ) : orders ? (
        <>
          <section className="space-y-3">
            <h2 className="font-semibold text-lg">Siap dikirim ({toShip.length})</h2>
            {toShip.length === 0 ? (
              <div className="bg-white border border-[#E6E2DC] rounded-2xl p-10 text-center">
                <PackageCheck className="w-9 h-9 text-[#1E463A] mx-auto mb-3" aria-hidden />
                <p className="font-serif text-xl font-bold">Tidak ada pesanan menunggu pengiriman</p>
                <p className="text-sm text-[#1E463A]/70 mt-1">Pesanan yang sudah dibayar akan muncul di sini.</p>
              </div>
            ) : (
              <ul className="space-y-4">
                {toShip.map((o) => (
                  <ShipmentCard key={o.order_id} order={o} onDone={load} />
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-semibold text-lg">Dalam pengiriman ({shipped.length})</h2>
            {shipped.length === 0 ? (
              <p className="text-sm text-[#1E463A]/70">Belum ada pesanan yang sedang dikirim.</p>
            ) : (
              <ul className="space-y-4">
                {shipped.map((o) => (
                  <ShipmentCard key={o.order_id} order={o} onDone={load} />
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
