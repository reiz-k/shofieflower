'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  CalendarClock,
  LogOut,
  ExternalLink,
  Flower2,
} from 'lucide-react';

const MENU_ITEMS = [
  { href: '/admin', label: 'Ringkasan Operasional', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Katalog & Varian (UC-09)', icon: Package },
  { href: '/admin/orders', label: 'Pesanan & Kurir (UC-10)', icon: ShoppingBag },
  { href: '/admin/rentals', label: 'Monitoring Sewa (UC-11)', icon: CalendarClock },
];

export default function AdminSidebar({
  userName,
  userRole,
}: {
  userName: string;
  userRole: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  return (
    <aside className="w-full lg:w-72 bg-[#1E463A] text-white flex flex-col shrink-0 lg:min-h-screen border-r border-white/10">
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#D96B8A] flex items-center justify-center shadow-sm">
            <Flower2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="font-serif text-xl font-bold tracking-tight block">
              ShofieFlower
            </span>
            <span className="text-[11px] uppercase tracking-widest text-[#F7B2C4] font-semibold">
              Panel Operasional
            </span>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1.5">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-[#D96B8A] text-white shadow-sm'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-4 py-3 rounded-xl bg-white/8">
          <p className="text-xs text-white/60">Masuk sebagai ({userRole})</p>
          <p className="text-sm font-semibold text-white truncate">{userName}</p>
        </div>

        <Link
          href="/"
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/20 text-xs font-medium text-white/90 hover:bg-white/10 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Lihat Toko Customer
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-semibold transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar Akun
        </button>
      </div>
    </aside>
  );
}