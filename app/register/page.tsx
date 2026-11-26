'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Flower2, ArrowRight, Loader2, User, Mail, Phone, Lock } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Gagal mendaftar.');
        setLoading(false);
        return;
      }

      router.push('/login?registered=true');
    } catch {
      setError('Terjadi kesalahan jaringan.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#FAF8F5]">
      <div className="hidden lg:flex flex-col justify-between bg-[#1E463A] p-12 text-[#FAF8F5] relative overflow-hidden">
        <div className="absolute -left-20 top-24 w-80 h-80 rounded-full bg-[#D96B8A]/20 blur-3xl" />

        <Link href="/" className="flex items-center gap-2.5 z-10">
          <div className="w-10 h-10 rounded-full bg-[#FCEEF2] flex items-center justify-center">
            <Flower2 className="w-5 h-5 text-[#D96B8A]" />
          </div>
          <span className="font-serif text-2xl font-semibold">ShofieFlower</span>
        </Link>

        <div className="space-y-5 max-w-md z-10">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#FCEEF2]/15 text-[#FCEEF2] text-xs font-medium uppercase tracking-wider">
            Keanggotaan Pelanggan
          </span>
          <h1 className="font-serif text-4xl leading-tight font-medium">
            Kemudahan Pesan Buket Custom & Sewa Perlengkapan Wisuda.
          </h1>
          <ul className="space-y-3 text-sm text-[#D4E2DC]">
            <li>• Kalkulasi otomatis buket hiasan uang & kartu ucapan</li>
            <li>• Cek ketersediaan jadwal sewa toga & jas secara real-time</li>
            <li>• Pembayaran instan via QRIS & Virtual Account</li>
          </ul>
        </div>

        <div className="text-xs text-[#A3BEB5] z-10">
          ShofieFlower Pekanbaru • Melayani Sepenuh Hati
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-7 bg-white p-8 sm:p-10 rounded-2xl border border-[#E6E2DC] shadow-sm">
          <div className="space-y-1.5">
            <h2 className="font-serif text-3xl font-semibold text-[#1E463A]">
              Buat Akun Baru
            </h2>
            <p className="text-sm text-[#5C6B66]">
              Lengkapi data diri Anda untuk mulai memesan di ShofieFlower.
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-[#FCEEF2] border border-[#D96B8A]/30 text-[#B04161] text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#1E463A]">
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#7D8C87] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Siti Rahmawati"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E6E2DC] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1E463A] focus:bg-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#1E463A]">
                Email Aktif
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7D8C87] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="nama@email.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E6E2DC] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1E463A] focus:bg-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#1E463A]">
                Nomor WhatsApp
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#7D8C87] absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="0812xxxxxxxx"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E6E2DC] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1E463A] focus:bg-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#1E463A]">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7D8C87] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E6E2DC] bg-[#FAF8F5] text-sm focus:outline-none focus:border-[#1E463A] focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-[#1E463A] hover:bg-[#16352C] text-white font-medium text-sm flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-60 mt-2"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  Daftar Sekarang <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-[#5C6B66]">
            Sudah memiliki akun?{' '}
            <Link
              href="/login"
              className="font-semibold text-[#D96B8A] hover:underline underline-offset-4"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}