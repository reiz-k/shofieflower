'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Flower2, ArrowRight, Loader2, Lock, Mail } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Gagal masuk.');
        setLoading(false);
        return;
      }

      // Kembali ke halaman yang tadi dituju (mis. /cart) bila aman, selain itu ke halaman sesuai peran.
      const wanted = new URLSearchParams(window.location.search).get('redirect');
      const safeWanted = wanted && wanted.startsWith('/') && !wanted.startsWith('//') ? wanted : null;
      const target = data.user?.role === 'CUSTOMER' ? safeWanted || '/' : data.redirectUrl || '/';

      // Muat ulang penuh agar cookie login pasti terbaca dan cache navigasi lama tidak dipakai
      window.location.assign(target);
    } catch {
      setError('Koneksi bermasalah. Silakan coba lagi.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF8F5]">
      {/* Kiri: Editorial Botanical Showcase */}
      <div className="hidden lg:flex flex-col justify-between bg-[#1E463A] p-12 text-[#FAF8F5] relative overflow-hidden">
        <div className="absolute -right-24 -bottom-24 w-96 h-96 rounded-full bg-[#D96B8A]/20 blur-3xl" />
        <div className="absolute top-16 right-16 w-64 h-64 rounded-full bg-[#2C5E4F] blur-2xl" />

        <Link href="/" className="flex items-center gap-2.5 z-10">
          <div className="w-10 h-10 rounded-full bg-[#FCEEF2] flex items-center justify-center text-[#1E463A]">
            <Flower2 className="w-5 h-5 text-[#D96B8A]" />
          </div>
          <span className="font-serif text-2xl font-semibold tracking-tight">
            ShofieFlower
          </span>
        </Link>

        <div className="space-y-6 max-w-md z-10">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#FCEEF2]/15 text-[#FCEEF2] text-xs font-medium tracking-wider uppercase">
            Spesialis Momen Wisuda Pekanbaru
          </span>
          <h1 className="font-serif text-4xl leading-tight font-medium">
            Rangkai Setiap Pencapaian dengan Sentuhan Bunga & Keanggunan.
          </h1>
          <p className="text-[#D4E2DC] text-sm leading-relaxed">
            Pesan buket bunga segar, buket uang custom, papan ucapan, hingga reservasi
            sewa toga & jas wisuda UIN Suska Riau dalam satu platform terpadu.
          </p>
        </div>

        <div className="text-xs text-[#A3BEB5] z-10">
          Jl. Buluh Cina Ujung Dekat Portal UIN SUSKA, Pekanbaru
        </div>
      </div>

      {/* Kanan: Form Bersih */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8 bg-white p-8 sm:p-10 rounded-2xl border border-[#E6E2DC] shadow-sm">
          <div className="space-y-2">
            <Link href="/" className="lg:hidden inline-flex items-center gap-2 text-[#1E463A] mb-2">
              <Flower2 className="w-5 h-5 text-[#D96B8A]" />
              <span className="font-serif text-xl font-bold">ShofieFlower</span>
            </Link>
            <h2 className="font-serif text-3xl font-semibold text-[#1E463A]">
              Selamat Datang Kembali
            </h2>
            <p className="text-sm text-[#5C6B66]">
              Masuk untuk melanjutkan pemesanan atau memantau status sewa Anda.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FCEEF2] border border-[#D96B8A]/30 text-[#B04161] text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#1E463A]">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7D8C87] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mahasiswa@uin-suska.ac.id"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E6E2DC] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1E463A] focus:bg-white transition"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#1E463A]">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7D8C87] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E6E2DC] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1E463A] focus:bg-white transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-[#D96B8A] hover:bg-[#C45877] text-white font-medium text-sm flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Masuk Sekarang <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-[#5C6B66]">
            Belum punya akun?{' '}
            <Link
              href="/register"
              className="font-semibold text-[#1E463A] hover:text-[#D96B8A] underline underline-offset-4"
            >
              Daftar Akun Pelanggan
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}