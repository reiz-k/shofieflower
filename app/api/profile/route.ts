import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { getSession, signToken } from '@/lib/auth';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { user_id: Number(session.user_id) },
    select: { name: true, email: true, phone: true, created_at: true },
  });
  if (!user) return NextResponse.json({ error: 'Akun tidak ditemukan.' }, { status: 404 });
  return NextResponse.json({ user });
}

// Ubah nama/WhatsApp, atau kata sandi (wajib kirim current_password).
export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    const userId = Number(session.user_id);

    const body = await req.json();
    const data: { name?: string; phone?: string; password?: string } = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (!name || name.length > 100) {
        return NextResponse.json({ error: 'Nama wajib diisi (maksimal 100 karakter).' }, { status: 400 });
      }
      data.name = name;
    }
    if (body.phone !== undefined) {
      const phone = String(body.phone).trim();
      if (!/^\+?[0-9\s-]{8,20}$/.test(phone)) {
        return NextResponse.json({ error: 'Nomor WhatsApp tidak valid.' }, { status: 400 });
      }
      data.phone = phone;
    }
    if (body.new_password !== undefined) {
      const next = String(body.new_password);
      if (next.length < 8) {
        return NextResponse.json({ error: 'Kata sandi baru minimal 8 karakter.' }, { status: 400 });
      }
      const user = await prisma.user.findUnique({ where: { user_id: userId } });
      const ok = user && (await bcrypt.compare(String(body.current_password ?? ''), user.password));
      if (!ok) return NextResponse.json({ error: 'Kata sandi saat ini salah.' }, { status: 400 });
      data.password = await bcrypt.hash(next, 10);
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'Tidak ada perubahan.' }, { status: 400 });
    }

    const updated = await prisma.user.update({ where: { user_id: userId }, data });

    const response = NextResponse.json({ message: 'Profil diperbarui.', user: { name: updated.name, phone: updated.phone } });
    if (data.name) {
      const token = await signToken({ user_id: updated.user_id, email: updated.email, name: updated.name, role: updated.role });
      response.cookies.set('shofie_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24,
      });
    }
    return response;
  } catch (error) {
    console.error('PATCH profile error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui profil.' }, { status: 500 });
  }
}
