import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminSidebar from '@/components/admin/AdminSidebar';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (!session) {
    redirect('/login?redirect=/admin');
  }

  const role = String(session.role || '');
  if (role !== 'ADMIN' && role !== 'OWNER') {
    redirect('/');
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF8F5] text-[#1E463A]">
      <AdminSidebar
        userName={String(session.name || 'Admin ShofieFlower')}
        userRole={role}
      />
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-hidden">{children}</main>
    </div>
  );
}