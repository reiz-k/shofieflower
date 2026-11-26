import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { itemId } = await context.params;
    const { qty } = await req.json();

    if (!qty || Number(qty) < 1) {
      return NextResponse.json({ error: 'Jumlah minimal 1.' }, { status: 400 });
    }

    const cartItem = await prisma.cartItem.findUnique({
      where: { cart_item_id: Number(itemId) },
      include: { cart: true, product: true, variant: true },
    });

    if (!cartItem || cartItem.cart.user_id !== Number(session.user_id)) {
      return NextResponse.json({ error: 'Item keranjang tidak ditemukan.' }, { status: 404 });
    }

    const maxStock = cartItem.variant
      ? cartItem.variant.stock_qty
      : cartItem.product.stock_availability;

    if (cartItem.product.product_type === 'READY_STOCK' && Number(qty) > maxStock) {
      return NextResponse.json(
        { error: `Stok tersedia maksimal ${maxStock} unit.` },
        { status: 400 }
      );
    }

    const updated = await prisma.cartItem.update({
      where: { cart_item_id: Number(itemId) },
      data: { qty: Number(qty) },
    });

    return NextResponse.json({ message: 'Jumlah diperbarui.', item: updated });
  } catch (error) {
    console.error('PATCH CartItem error:', error);
    return NextResponse.json({ error: 'Gagal mengubah jumlah item.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ itemId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { itemId } = await context.params;
    const cartItem = await prisma.cartItem.findUnique({
      where: { cart_item_id: Number(itemId) },
      include: { cart: true },
    });

    if (!cartItem || cartItem.cart.user_id !== Number(session.user_id)) {
      return NextResponse.json({ error: 'Item keranjang tidak ditemukan.' }, { status: 404 });
    }

    await prisma.cartItem.delete({
      where: { cart_item_id: Number(itemId) },
    });

    return NextResponse.json({ message: 'Item dihapus dari keranjang.' });
  } catch (error) {
    console.error('DELETE CartItem error:', error);
    return NextResponse.json({ error: 'Gagal menghapus item.' }, { status: 500 });
  }
}