import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProfileClient from '@/components/ProfileClient';

export const metadata = { title: 'Profil Saya | ShofieFlower' };

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) redirect('/login?redirect=/profile');
  if (session.role !== 'CUSTOMER') redirect(session.role === 'OWNER' ? '/owner/dashboard' : '/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1E463A]">
      <Navbar user={session} />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <ProfileClient />
      </main>
      <Footer />
    </div>
  );
}
