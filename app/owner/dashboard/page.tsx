import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminSidebar from '@/components/admin/AdminSidebar';
import OwnerAnalyticsClient from '@/components/owner/OwnerAnalyticsClient';

export default async function OwnerDashboardPage() {
  const session = await getSession();

  if (!session) {
    redirect('/login?redirect=/owner/dashboard');
  }

  const role = String(session.role || '');
  if (role !== 'OWNER' && role !== 'ADMIN') {
    redirect('/');
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FAF8F5] text-[#1E463A]">
      <AdminSidebar
        userName={String(session.name || 'Owner ShofieFlower')}
        userRole={role}
      />
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-x-hidden">
        <OwnerAnalyticsClient />
      </main>
    </div>
  );
}