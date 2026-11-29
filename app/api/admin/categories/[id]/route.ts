import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { slugify, uniqueCategorySlug } from '@/lib/slug';

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    const categoryId = Number((await context.params).id);
    if (!Number.isInteger(categoryId)) {
      return NextResponse.json({ error: 'ID kategori tidak valid.' }, { status: 400 });
    }

    const { name } = await req.json();
    const trimmed = typeof name === 'string' ? name.trim() : '';
    if (!trimmed || trimmed.length > 100) {
      return NextResponse.json({ error: 'Nama kategori wajib diisi (maksimal 100 karakter).' }, { status: 400 });
    }

    const dupe = await prisma.category.findFirst({
      where: { name: trimmed, NOT: { category_id: categoryId } },
    });
    if (dupe) {
      return NextResponse.json({ error: 'Kategori dengan nama itu sudah ada.' }, { status: 409 });
    }

    const exists = await prisma.category.findUnique({ where: { category_id: categoryId } });
    if (!exists) {
      return NextResponse.json({ error: 'Kategori tidak ditemukan.' }, { status: 404 });
    }

    const category = await prisma.category.update({
      where: { category_id: categoryId },
      data: { name: trimmed, slug: await uniqueCategorySlug(slugify(trimmed), categoryId) },
    });
    return NextResponse.json({ category });
  } catch (error) {
    console.error('PATCH category error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui kategori.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    const categoryId = Number((await context.params).id);
    if (!Number.isInteger(categoryId)) {
      return NextResponse.json({ error: 'ID kategori tidak valid.' }, { status: 400 });
    }

    const productCount = await prisma.product.count({ where: { category_id: categoryId } });
    if (productCount > 0) {
      return NextResponse.json(
        { error: `Kategori masih dipakai ${productCount} produk. Pindahkan atau hapus produknya dulu.` },
        { status: 409 }
      );
    }

    await prisma.category.delete({ where: { category_id: categoryId } });
    return NextResponse.json({ message: 'Kategori dihapus.' });
  } catch (error) {
    console.error('DELETE category error:', error);
    return NextResponse.json({ error: 'Gagal menghapus kategori.' }, { status: 500 });
  }
}
