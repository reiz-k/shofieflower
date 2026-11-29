import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { slugify, uniqueCategorySlug } from '@/lib/slug';

// GET publik: dipakai form produk dan filter katalog. ?counts=1 (khusus admin) menyertakan jumlah produk.
export async function GET(req: Request) {
  const withCounts = new URL(req.url).searchParams.get('counts') === '1';

  if (withCounts) {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }
    const rows = await prisma.category.findMany({
      orderBy: { category_id: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    return NextResponse.json({
      categories: rows.map((c) => ({
        category_id: c.category_id,
        name: c.name,
        slug: c.slug,
        product_count: c._count.products,
      })),
    });
  }

  const categories = await prisma.category.findMany({ orderBy: { category_id: 'asc' } });
  return NextResponse.json({ categories });
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    const { name } = await req.json();
    const trimmed = typeof name === 'string' ? name.trim() : '';
    if (!trimmed) {
      return NextResponse.json({ error: 'Nama kategori wajib diisi.' }, { status: 400 });
    }
    if (trimmed.length > 100) {
      return NextResponse.json({ error: 'Nama kategori maksimal 100 karakter.' }, { status: 400 });
    }

    const dupe = await prisma.category.findFirst({ where: { name: trimmed } });
    if (dupe) {
      return NextResponse.json({ error: 'Kategori dengan nama itu sudah ada.' }, { status: 409 });
    }

    const category = await prisma.category.create({
      data: { name: trimmed, slug: await uniqueCategorySlug(slugify(trimmed)) },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error('Create category error:', error);
    return NextResponse.json({ error: 'Gagal membuat kategori.' }, { status: 500 });
  }
}
