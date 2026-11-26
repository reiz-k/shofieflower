import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      include: {
        category: true,
        variants: { orderBy: { variant_id: 'asc' } },
      },
      orderBy: { product_id: 'desc' },
    });

    return NextResponse.json({
      products: products.map((p) => ({
        ...p,
        price: Number(p.price),
      })),
    });
  } catch (error) {
    console.error('GET Admin Products error:', error);
    return NextResponse.json({ error: 'Gagal mengambil daftar produk.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'ADMIN' && session.role !== 'OWNER')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await req.json();
    const {
      category_id,
      name,
      description,
      price,
      image,
      product_type,
      is_customizable,
      custom_rules,
      stock_availability,
      variants = [],
    } = body;

    if (!category_id || !name || price === undefined) {
      return NextResponse.json(
        { error: 'Kategori, nama produk, dan harga wajib diisi.' },
        { status: 400 }
      );
    }

    const created = await prisma.product.create({
      data: {
        category_id: Number(category_id),
        name: name.trim(),
        description: description || '',
        price: Number(price),
        image: image || '/uploads/placeholder.jpg',
        product_type: product_type || 'READY_STOCK',
        is_customizable: Boolean(is_customizable),
        custom_rules: custom_rules || null,
        stock_availability: Number(stock_availability) || 0,
        variants:
          Array.isArray(variants) && variants.length > 0
            ? {
                create: variants
                  .filter((v: { size_or_type: string }) => v.size_or_type?.trim())
                  .map((v: { size_or_type: string; stock_qty: number }) => ({
                    size_or_type: v.size_or_type.trim(),
                    stock_qty: Number(v.stock_qty) || 0,
                  })),
              }
            : undefined,
      },
      include: { category: true, variants: true },
    });

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    console.error('POST Admin Product error:', error);
    return NextResponse.json({ error: 'Gagal menyimpan produk baru.' }, { status: 500 });
  }
}