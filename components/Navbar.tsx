'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Flower2, ShoppingBag, LogOut, LayoutDashboard, PackageCheck, UserRound } from 'lucide-react';
import type { UserSession } from '@/lib/auth';

interface NavbarProps {
  user: UserSession | null;
  cartCount?: number;
}

export default function Navbar({ user, cartCount = 0 }: NavbarProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E6E2DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Logo Brand */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-full bg-[#1E463A] flex items-center justify-center text-[#FCEEF2] group-hover:bg-[#D96B8A] transition-colors">
            <Flower2 className="w-5 h-5" />
          </div>
          <div>
            <span className="font-serif text-2xl font-bold text-[#1E463A] tracking-tight block leading-none">
              ShofieFlower
            </span>
            <span className="text-xs text-[#7D8C87]">
              Buket & sewa wisuda
            </span>
          </div>
        </Link>

        {/* Navigasi Tengah */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#3D4A46]">
          <Link href="/" className="hover:text-[#D96B8A] transition">
            Katalog Produk
          </Link>
          <Link href="/#keunggulan" className="hover:text-[#D96B8A] transition">
            Layanan Sewa & Custom
          </Link>
          {user?.role === 'CUSTOMER' && (
            <Link href="/orders" className="hover:text-[#D96B8A] transition flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-[#1E463A]" />
              Pesanan Saya
            </Link>
          )}
          {user?.role === 'CUSTOMER' && (
            <Link href="/profile" className="hover:text-[#D96B8A] transition flex items-center gap-1.5">
              <UserRound className="w-4 h-4 text-[#1E463A]" />
              Profil
            </Link>
          )}
          {user?.role === 'ADMIN' && (
            <Link
              href="/admin"
              className="px-3.5 py-1.5 rounded-full bg-[#E8F0EC] text-[#1E463A] font-semibold flex items-center gap-1.5"
            >
              <LayoutDashboard className="w-4 h-4" /> Panel Admin
            </Link>
          )}
          {user?.role === 'OWNER' && (
            <Link
              href="/owner/dashboard"
              className="px-3.5 py-1.5 rounded-full bg-[#FCEEF2] text-[#B04161] font-semibold flex items-center gap-1.5"
            >
              <LayoutDashboard className="w-4 h-4" /> Dashboard Owner
            </Link>
          )}
        </nav>

        {/* Aksi Kanan */}
        <div className="flex items-center gap-3">
          {(!user || user.role === 'CUSTOMER') && (
            <Link
              href="/cart"
              className="relative p-2.5 rounded-full bg-white border border-[#E6E2DC] text-[#1E463A] hover:border-[#D96B8A] transition"
              title="Keranjang Belanja"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#D96B8A] text-white text-[11px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-3 pl-2 border-l border-[#E6E2DC]">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-semibold text-[#1E463A] leading-tight">
                  {user.name}
                </p>
                <p className="text-[11px] text-[#7D8C87]">{user.role}</p>
              </div>
              <button
                onClick={handleLogout}
                aria-label="Keluar"
                className="p-2.5 rounded-full bg-[#FCEEF2] text-[#B04161] hover:bg-[#D96B8A] hover:text-white transition"
                title="Keluar"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-[#1E463A] hover:bg-[#E8F0EC] transition"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#1E463A] text-white hover:bg-[#15332A] transition shadow-sm"
              >
                Daftar
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Navigasi mobile: menu tengah disembunyikan di layar kecil */}
      <nav
        aria-label="Menu utama"
        className="md:hidden border-t border-[#E6E2DC] px-4 py-2 flex gap-5 overflow-x-auto text-sm font-medium text-[#3D4A46] whitespace-nowrap"
      >
        <Link href="/" className="py-1">Katalog</Link>
        <Link href="/#keunggulan" className="py-1">Layanan</Link>
        {user?.role === 'CUSTOMER' && (
          <>
            <Link href="/orders" className="py-1">Pesanan saya</Link>
            <Link href="/profile" className="py-1">Profil</Link>
          </>
        )}
        {user?.role === 'ADMIN' && <Link href="/admin" className="py-1">Panel admin</Link>}
        {user?.role === 'OWNER' && <Link href="/owner/dashboard" className="py-1">Dashboard owner</Link>}
      </nav>
    </header>
  );
}