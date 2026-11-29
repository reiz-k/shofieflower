'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Tags,
  Truck,
  FileBarChart,
  AlarmClock,
  Package,
  ShoppingBag,
  CalendarClock,
  LogOut,
  ExternalLink,
  Flower2,
} from 'lucide-react';

const ADMIN_MENU = [
  { href: '/admin', label: 'Ringkasan', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Produk & varian', icon: Package },
  { href: '/admin/categories', label: 'Kategori', icon: Tags },
  { href: '/admin/orders', label: 'Pesanan', icon: ShoppingBag },
  { href: '/admin/shipments', label: 'Pengiriman & resi', icon: Truck },
  { href: '/admin/rentals', label: 'Sewa & jatuh tempo', icon: CalendarClock },
];

const OWNER_MENU = [
  { href: '/owner/dashboard', label: 'Analisis penjualan', icon: LayoutDashboard },
  { href: '/owner/laporan', label: 'Laporan penjualan', icon: FileBarChart },
  { href: '/owner/jatuh-tempo', label: 'Sewa jatuh tempo', icon: AlarmClock },
];

export default function AdminSidebar({
  userName,
  userRole,
}: {
  userName: string;
  userRole: string;
}) {
  const pathname = usePathname();
  const MENU_ITEMS = userRole === 'OWNER' ? OWNER_MENU : ADMIN_MENU;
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
            <span className="text-xs text-[#F7B2C4] font-semibold">
              Panel operasional
            </span>
          </div>
        </div>
      </div>

      <nav aria-label="Menu utama" className="flex-1 p-3 lg:p-4 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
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
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-white ${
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
          <p className="text-xs text-white/60">Masuk sebagai {userRole === 'OWNER' ? 'owner' : 'admin'}</p>
          <p className="text-sm font-semibold text-white truncate">{userName}</p>
        </div>

        <Link
          href="/"
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/20 text-xs font-medium text-white/90 hover:bg-white/10 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Lihat toko
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-semibold transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar
        </button>
      </div>
    </aside>
  );
}