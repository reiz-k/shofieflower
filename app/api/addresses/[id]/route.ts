import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

async function ownAddress(id: string) {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 }) };
  const addressId = Number(id);
  if (!Number.isInteger(addressId)) {
    return { error: NextResponse.json({ error: 'ID alamat tidak valid.' }, { status: 400 }) };
  }
  const userId = Number(session.user_id);
  const found = await prisma.address.findFirst({ where: { address_id: addressId, user_id: userId } });
  if (!found) return { error: NextResponse.json({ error: 'Alamat tidak ditemukan.' }, { status: 404 }) };
  return { userId, found };
}

// Jadikan alamat utama
export async function PATCH(_req: Request, context: { params: Promise<{ id: string }> }) {
  const own = await ownAddress((await context.params).id);
  if ('error' in own) return own.error;

  await prisma.$transaction([
    prisma.address.updateMany({ where: { user_id: own.userId }, data: { is_default: false } }),
    prisma.address.update({ where: { address_id: own.found.address_id }, data: { is_default: true } }),
  ]);
  return NextResponse.json({ message: 'Alamat utama diperbarui.' });
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  const own = await ownAddress((await context.params).id);
  if ('error' in own) return own.error;

  await prisma.address.delete({ where: { address_id: own.found.address_id } });
  if (own.found.is_default) {
    const next = await prisma.address.findFirst({ where: { user_id: own.userId }, orderBy: { address_id: 'desc' } });
    if (next) await prisma.address.update({ where: { address_id: next.address_id }, data: { is_default: true } });
  }
  return NextResponse.json({ message: 'Alamat dihapus.' });
}
