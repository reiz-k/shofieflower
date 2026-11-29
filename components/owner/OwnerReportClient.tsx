'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, Loader2, ReceiptText } from 'lucide-react';

interface Row {
  invoice_number: string;
  order_date: string;
  customer_name: string;
  items_summary: string;
  total_paid: number;
  payment_method: string;
}

interface Report {
  summary: { orders: number; revenue: number; shipping: number };
  rows: Row[];
}

const rupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

const ymd = (d: Date) => {
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export default function OwnerReportClient() {
  const today = new Date();
  const [from, setFrom] = useState(ymd(new Date(today.getTime() - 29 * 86400000)));
  const [to, setTo] = useState(ymd(today));
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/owner/report?from=${from}&to=${to}`);
      const data = await res.json();
      if (!res.ok) {
        setReport(null);
        setError(data.error || 'Gagal memuat laporan.');
      } else {
        setReport(data);
      }
    } catch {
      setError('Koneksi terputus. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const inputCls =
    'rounded-xl border border-[#E6E2DC] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#1E463A]';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-[#1E463A]">Laporan penjualan</h1>
        <p className="text-sm text-[#1E463A]/70 mt-1">
          Hanya pesanan dengan pembayaran berhasil. Pilih rentang tanggal lalu unduh sebagai CSV untuk Excel.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="flex flex-wrap items-end gap-4 bg-white border border-[#E6E2DC] rounded-2xl p-5"
      >
        <label className="text-sm font-medium">
          <span className="block mb-1.5">Dari tanggal</span>
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
        </label>
        <label className="text-sm font-medium">
          <span className="block mb-1.5">Sampai tanggal</span>
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={inputCls} />
        </label>
        <a
          href={`/api/owner/report?from=${from}&to=${to}&format=csv`}
          className="ml-auto inline-flex items-center gap-2 rounded-xl bg-[#1E463A] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#15332A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D96B8A]"
        >
          <Download className="w-4 h-4" aria-hidden /> Unduh CSV
        </a>
      </form>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
          {error}
        </p>
      )}

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" aria-label="Memuat" />
        </div>
      ) : report ? (
        <>
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['Pesanan lunas', String(report.summary.orders)],
              ['Pendapatan', rupiah(report.summary.revenue)],
              ['Dari ongkos kirim', rupiah(report.summary.shipping)],
            ].map(([k, v]) => (
              <div key={k} className="bg-white border border-[#E6E2DC] rounded-2xl p-5">
                <dt className="text-sm text-[#1E463A]/70">{k}</dt>
                <dd className="font-serif text-2xl font-bold mt-1">{v}</dd>
              </div>
            ))}
          </dl>

          {report.rows.length === 0 ? (
            <div className="bg-white border border-[#E6E2DC] rounded-2xl p-12 text-center">
              <ReceiptText className="w-9 h-9 text-[#D96B8A] mx-auto mb-3" aria-hidden />
              <p className="font-serif text-xl font-bold">Belum ada pesanan lunas</p>
              <p className="text-sm text-[#1E463A]/70 mt-1">Coba perlebar rentang tanggalnya.</p>
            </div>
          ) : (
            <div className="bg-white border border-[#E6E2DC] rounded-2xl overflow-x-auto">
              <table className="w-full text-sm min-w-[720px]">
                <thead className="bg-[#FAF8F5] text-left text-[#1E463A]/70">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Invoice</th>
                    <th className="px-4 py-3 font-semibold">Tanggal</th>
                    <th className="px-4 py-3 font-semibold">Pelanggan</th>
                    <th className="px-4 py-3 font-semibold">Produk</th>
                    <th className="px-4 py-3 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((r) => (
                    <tr key={r.invoice_number} className="border-t border-[#E6E2DC] align-top">
                      <td className="px-4 py-3 font-medium whitespace-nowrap">{r.invoice_number}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {new Date(r.order_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3">{r.customer_name}</td>
                      <td className="px-4 py-3 text-[#1E463A]/80">{r.items_summary}</td>
                      <td className="px-4 py-3 text-right font-semibold whitespace-nowrap">{rupiah(r.total_paid)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
