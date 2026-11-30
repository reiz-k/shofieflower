import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await context.params;
    const productId = Number(id);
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

    const existing = await prisma.product.findUnique({
      where: { product_id: productId },
      select: { custom_rules: true },
    });

    const oldRules =
      existing?.custom_rules && typeof existing.custom_rules === 'object'
        ? (existing.custom_rules as Record<string, unknown>)
        : {};

    const mergedCustomRules = is_customizable
      ? {
          ...oldRules,
          ...(custom_rules && typeof custom_rules === 'object' ? custom_rules : {}),
          ...(oldRules.package_options ? { allow_money_bouquet: undefined } : {}),
        }
      : null;

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { product_id: productId },
        data: {
          category_id: Number(category_id),
          name: name.trim(),
          description: description || '',
          price: Number(price),
          image,
          product_type,
          is_customizable: Boolean(is_customizable),
          custom_rules: mergedCustomRules,
          stock_availability: Number(stock_availability) || 0,
        },
      });

      const incomingIds = variants
        .filter((v: { variant_id?: number }) => v.variant_id)
        .map((v: { variant_id: number }) => Number(v.variant_id));

      await tx.productVariant.deleteMany({
        where: {
          product_id: productId,
          ...(incomingIds.length > 0 ? { variant_id: { notIn: incomingIds } } : {}),
        },
      });

      for (const v of variants) {
        if (!v.size_or_type?.trim()) continue;
        if (v.variant_id) {
          await tx.productVariant.update({
            where: { variant_id: Number(v.variant_id) },
            data: {
              size_or_type: v.size_or_type.trim(),
              stock_qty: Number(v.stock_qty) || 0,
            },
          });
        } else {
          await tx.productVariant.create({
            data: {
              product_id: productId,
              size_or_type: v.size_or_type.trim(),
              stock_qty: Number(v.stock_qty) || 0,
            },
          });
        }
      }

      return prod;
    });

    return NextResponse.json({ product: updated });
  } catch (error) {
    console.error('PUT Admin Product error:', error);
    return NextResponse.json({ error: 'Gagal memperbarui produk.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await context.params;
    await prisma.product.delete({
      where: { product_id: Number(id) },
    });

    return NextResponse.json({ message: 'Produk berhasil dihapus.' });
  } catch (error) {
    console.error('DELETE Admin Product error:', error);
    return NextResponse.json(
      { error: 'Produk tidak dapat dihapus karena sudah terikat dengan riwayat pesanan.' },
      { status: 400 }
    );
  }
}