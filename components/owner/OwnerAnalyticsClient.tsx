'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  Banknote,
  ShoppingBag,
  CalendarClock,
  AlertTriangle,
  Download,
  Loader2,
  TrendingUp,
} from 'lucide-react';

interface AnalyticsPayload {
  kpi: {
    totalRevenue: number;
    totalOrders: number;
    activeRentalsCount: number;
    lateReturnRate: number;
    lateRentalsCount: number;
  };
  revenueTrend: Array<{ label: string; pendapatan: number; pesanan: number }>;
  categoryDistribution: Array<{ name: string; value: number; qty: number }>;
  topProducts: Array<{
    name: string;
    product_type: string;
    qty: number;
    revenue: number;
  }>;
  salesReportRows: Array<{
    invoice_number: string;
    order_date: string;
    customer_name: string;
    customer_phone: string;
    items_summary: string;
    shipping_cost: number;
    total_paid: number;
    payment_method: string;
    order_status: string;
  }>;
}

const CHART_COLORS = ['#1E463A', '#D96B8A', '#2F6B58', '#E893AB', '#4E8C78'];

export default function OwnerAnalyticsClient() {
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/owner/analytics?period=${period}`);
      const json = await res.json();
      if (res.ok) {
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const formatRupiah = (val: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(val);

  const handleExportCSV = () => {
    if (!data || data.salesReportRows.length === 0) {
      alert('Tidak ada data transaksi lunas untuk diekspor pada periode ini.');
      return;
    }

    const headers = [
      'No Invoice',
      'Tanggal Transaksi',
      'Nama Pelanggan',
      'No WhatsApp',
      'Rincian Produk',
      'Ongkos Kirim (Rp)',
      'Total Dibayar (Rp)',
      'Metode Pembayaran',
      'Status Pesanan',
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvLines = [
      headers.map(escapeCsv).join(','),
      ...data.salesReportRows.map((row) =>
        [
          row.invoice_number,
          new Date(row.order_date).toLocaleDateString('id-ID'),
          row.customer_name,
          row.customer_phone,
          row.items_summary,
          row.shipping_cost,
          row.total_paid,
          row.payment_method,
          row.order_status,
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `Laporan_Penjualan_ShofieFlower_${period}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header & Filter Periode */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#D96B8A]">
            Executive Business Intelligence (UC-12)
          </span>
          <h1 className="font-serif text-3xl font-bold text-[#1E463A] mt-1">
            Dashboard Analisis Penjualan & Sewa
          </h1>
          <p className="text-sm text-[#1E463A]/70 mt-1">
            Evaluasi tren pendapatan musim wisuda, performa produk terlaris, dan tingkat
            kedisiplinan pengembalian sewa.
          </p>
        </div>

        {/* Toggle Filter Harian / Mingguan / Bulanan */}
        <div className="inline-flex p-1.5 rounded-2xl bg-white border border-[#1E463A]/15 shadow-xs self-start">
          {[
            { id: 'daily', label: 'Harian' },
            { id: 'weekly', label: 'Mingguan' },
            { id: 'monthly', label: 'Bulanan' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id as 'daily' | 'weekly' | 'monthly')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                period === tab.id
                  ? 'bg-[#1E463A] text-white shadow-xs'
                  : 'text-[#1E463A]/75 hover:text-[#1E463A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <div className="py-24 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#D96B8A]" />
        </div>
      ) : (
        <>
          {/* 4 Kartu KPI Utama */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-[#1E463A]/10 text-[#1E463A] flex items-center justify-center mb-3">
                <Banknote className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-[#1E463A]/65">
                Total Pendapatan (Lunas)
              </p>
              <p className="text-2xl font-bold text-[#1E463A] mt-1">
                {formatRupiah(data.kpi.totalRevenue)}
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-[#D96B8A]/15 text-[#D96B8A] flex items-center justify-center mb-3">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-[#1E463A]/65">Total Pesanan Masuk</p>
              <p className="text-2xl font-bold text-[#1E463A] mt-1">
                {data.kpi.totalOrders} Transaksi
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center mb-3">
                <CalendarClock className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-[#1E463A]/65">Pesanan Sewa Aktif</p>
              <p className="text-2xl font-bold text-[#1E463A] mt-1">
                {data.kpi.activeRentalsCount} Unit
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-[#1E463A]/12 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-3">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <p className="text-xs font-medium text-[#1E463A]/65">
                Tingkat Keterlambatan Sewa
              </p>
              <p className="text-2xl font-bold text-amber-700 mt-1">
                {data.kpi.lateReturnRate}%{' '}
                <span className="text-xs font-normal text-[#1E463A]/60">
                  ({data.kpi.lateRentalsCount} unit)
                </span>
              </p>
            </div>
          </div>

          {/* Grafik 1: Area Chart Tren Pendapatan (Lonjakan Musim Wisuda) */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-[#1E463A]/12 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#1E463A] flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#D96B8A]" />
                  Tren Pendapatan & Lonjakan Musim Wisuda
                </h2>
                <p className="text-xs text-[#1E463A]/65">
                  Akumulasi omzet terverifikasi (status pembayaran BERHASIL)
                </p>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.revenueTrend}
                  margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorShofieRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D96B8A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#1E463A" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E463A" strokeOpacity={0.1} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#1E463A', fontSize: 11 }}
                    axisLine={{ stroke: '#1E463A', strokeOpacity: 0.2 }}
                  />
                  <YAxis
                    tickFormatter={(v) => `Rp${(v / 1000).toLocaleString('id-ID')}k`}
                    tick={{ fill: '#1E463A', fontSize: 11 }}
                    axisLine={{ stroke: '#1E463A', strokeOpacity: 0.2 }}
                  />
                  <Tooltip
                    formatter={(value: number) => [formatRupiah(value), 'Pendapatan']}
                    contentStyle={{
                      borderRadius: '14px',
                      borderColor: '#1E463A20',
                      backgroundColor: '#FFFFFF',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="pendapatan"
                    stroke="#1E463A"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#colorShofieRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Grafik 2: Distribusi Penjualan per Kategori & Top 5 Produk Terlaris */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Pie Chart Distribusi Kategori */}
            <div className="bg-white p-6 rounded-3xl border border-[#1E463A]/12 shadow-sm space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#1E463A]">
                Distribusi Pendapatan per Kategori
              </h2>
              <p className="text-xs text-[#1E463A]/65">
                Perbandingan kontribusi Buket Uang, Bunga Wisuda, dan Sewa Toga/Jas
              </p>

              {data.categoryDistribution.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs text-[#1E463A]/55">
                  Belum ada data penjualan kategori pada periode ini.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.categoryDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={88}
                        paddingAngle={3}
                      >
                        {data.categoryDistribution.map((_entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: number) => formatRupiah(val)} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Bar Chart Top 5 Produk Terlaris */}
            <div className="bg-white p-6 rounded-3xl border border-[#1E463A]/12 shadow-sm space-y-3">
              <h2 className="font-serif text-xl font-bold text-[#1E463A]">
                Top 5 Produk Terlaris
              </h2>
              <p className="text-xs text-[#1E463A]/65">
                Berdasarkan total kuantitas unit terjual / disewa
              </p>

              {data.topProducts.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs text-[#1E463A]/55">
                  Belum ada data produk terjual pada periode ini.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.topProducts}
                      layout="vertical"
                      margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#1E463A"
                        strokeOpacity={0.1}
                      />
                      <XAxis type="number" tick={{ fill: '#1E463A', fontSize: 11 }} />
                      <YAxis
                        dataKey="name"
                        type="category"
                        width={130}
                        tick={{ fill: '#1E463A', fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(value: number) => [`${value} Unit`, 'Terjual/Disewa']}
                      />
                      <Bar dataKey="qty" fill="#D96B8A" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Tabel Ringkasan Laporan Penjualan + Tombol Export CSV */}
          <div className="bg-white rounded-3xl border border-[#1E463A]/12 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-[#1E463A]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#1E463A]">
                  Ringkasan Laporan Penjualan Terverifikasi
                </h2>
                <p className="text-xs text-[#1E463A]/65 mt-0.5">
                  Menampilkan {data.salesReportRows.length} transaksi lunas siap unduh untuk
                  pembukuan Owner.
                </p>
              </div>

              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E463A] hover:bg-[#16352c] text-white text-xs font-bold shadow-sm transition-colors self-start sm:self-auto"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#1E463A]/10 text-xs uppercase tracking-wider text-[#1E463A]/70">
                    <th className="py-3.5 px-4">Invoice</th>
                    <th className="py-3.5 px-4">Tanggal</th>
                    <th className="py-3.5 px-4">Pelanggan</th>
                    <th className="py-3.5 px-4">Rincian Item</th>
                    <th className="py-3.5 px-4 text-right">Total Dibayar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E463A]/10 text-sm">
                  {data.salesReportRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-xs text-[#1E463A]/60"
                      >
                        Belum ada transaksi dengan status pembayaran BERHASIL pada periode
                        ini.
                      </td>
                    </tr>
                  ) : (
                    data.salesReportRows.map((row) => (
                      <tr key={row.invoice_number} className="hover:bg-[#FAF8F5]/60">
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#1E463A]">
                          {row.invoice_number}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#1E463A]/75">
                          {new Date(row.order_date).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-xs text-[#1E463A]">
                            {row.customer_name}
                          </p>
                          <p className="text-[11px] text-[#1E463A]/60">
                            {row.customer_phone}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#1E463A]/85 max-w-xs truncate">
                          {row.items_summary}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-[#1E463A]">
                          {formatRupiah(row.total_paid)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}