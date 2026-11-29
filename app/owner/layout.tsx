import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminSidebar from '@/components/admin/AdminSidebar';

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login?redirect=/owner/dashboard');
  if (session.role !== 'OWNER') redirect('/');

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF8F5] text-[#1E463A]">
      <AdminSidebar userName={String(session.name || 'Owner')} userRole="OWNER" />
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-hidden">{children}</main>
    </div>
  );
}
