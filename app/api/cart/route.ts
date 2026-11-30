import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { meetsMinRental, MIN_RENTAL_MESSAGE } from '@/lib/rental';
import { isReferenceImageUrl } from '@/lib/uploads';
import { computeCustom, hasAnyCustomOption, parseRules } from '@/lib/custom-rules';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }

    const userId = Number(session.user_id);

    const cart = await prisma.cart.findUnique({
      where: { user_id: userId },
      include: {
        items: {
          include: {
            product: { include: { category: true } },
            variant: true,
          },
          orderBy: { cart_item_id: 'desc' },
        },
      },
    });

    if (!cart) {
      return NextResponse.json({ items: [], totalAmount: 0 });
    }

    const formattedItems = cart.items.map((item) => {
      const basePrice = Number(item.product.price);
      const customExtra = Number(item.extra_cost);

      let rentalDays = 1;
      if (item.product.product_type === 'RENTAL' && item.rental_start && item.rental_end) {
        const diff = item.rental_end.getTime() - item.rental_start.getTime();
        rentalDays = Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1);
      }

      const variantExtra = Number(item.variant?.additional_price ?? 0);

      const unitTotal =
        item.product.product_type === 'RENTAL'
          ? (basePrice + variantExtra) * rentalDays + customExtra
          : basePrice + customExtra;

      return {
        cart_item_id: item.cart_item_id,
        product_id: item.product_id,
        variant_id: item.variant_id,
        qty: item.qty,
        custom_note: item.custom_note,
        reference_image: item.reference_image,
        extra_cost: customExtra,
        rental_start: item.rental_start,
        rental_end: item.rental_end,
        rentalDays,
        unitTotal,
        subtotal: unitTotal * item.qty,
        product: {
          name: item.product.name,
          product_type: item.product.product_type,
          base_price: basePrice,
          image_url: item.product.image,
          stock: item.product.stock_availability,
          category_name: item.product.category.name,
        },
        variant: item.variant
          ? {
              size_label: item.variant.size_or_type,
              additional_price: Number(item.variant.additional_price),
              stock: item.variant.stock_qty,
            }
          : null,
      };
    });

    const totalAmount = formattedItems.reduce((acc, item) => acc + item.subtotal, 0);

    return NextResponse.json({
      cart_id: cart.cart_id,
      items: formattedItems,
      totalAmount,
    });
  } catch (error) {
    console.error('GET Cart error:', error);
    return NextResponse.json({ error: 'Gagal memuat keranjang.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Silakan masuk ke akun terlebih dahulu untuk memesan.' },
        { status: 401 }
      );
    }

    const userId = Number(session.user_id);

    // Token lama bisa merujuk ke akun yang sudah tidak ada (mis. setelah database diganti/di-seed ulang)
    const userExists = await prisma.user.findUnique({ where: { user_id: userId }, select: { user_id: true } });
    if (!userExists) {
      return NextResponse.json(
        { error: 'Sesi tidak valid (akun tidak ditemukan). Silakan keluar lalu masuk kembali.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      product_id,
      variant_id = null,
      qty = 1,
      custom_note = null,
      custom = null,
      reference_image = null,
      rental_start = null,
      rental_end = null,
    } = body;

    const product = await prisma.product.findUnique({
      where: { product_id: Number(product_id) },
      include: { variants: true },
    });

    if (!product) {
      return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 });
    }

    let resolvedVariantId: number | null = variant_id ? Number(variant_id) : null;

    if (product.product_type === 'RENTAL') {
      if (!rental_start || !rental_end) {
        return NextResponse.json(
          { error: 'Tanggal mulai dan tanggal kembali sewa wajib dipilih.' },
          { status: 400 }
        );
      }

      if (!meetsMinRental(String(rental_start), String(rental_end))) {
        return NextResponse.json({ error: MIN_RENTAL_MESSAGE }, { status: 400 });
      }

      const startDate = new Date(`${rental_start}T00:00:00.000Z`);
      const endDate = new Date(`${rental_end}T23:59:59.999Z`);

      const selectedVariant = resolvedVariantId
        ? product.variants.find((item) => item.variant_id === resolvedVariantId)
        : product.variants[0];

      if (!selectedVariant) {
        return NextResponse.json({ error: 'Varian ukuran tidak valid.' }, { status: 400 });
      }

      resolvedVariantId = selectedVariant.variant_id;
      const physicalStock = selectedVariant.stock_qty;

      const overlapping = await prisma.rentalBooking.count({
        where: {
          variant_id: resolvedVariantId,
          status: { in: ['RESERVED', 'ACTIVE', 'LAUNDRY'] },
          AND: [
            { start_date: { lte: endDate } },
            { laundry_until_date: { gte: startDate } },
          ],
        },
      });

      if (physicalStock - overlapping < Math.min(50, Math.max(1, Math.floor(Number(qty)) || 1))) {
        return NextResponse.json(
          { error: 'Stok unit tidak mencukupi pada rentang tanggal yang dipilih.' },
          { status: 400 }
        );
      }
    }

    // Biaya custom SELALU dihitung ulang di server dari custom_rules produk.
    let serverExtra = 0;
    let serverNote: string | null = null;
    const rules = parseRules(product.custom_rules);
    if (product.is_customizable && product.product_type !== 'RENTAL' && hasAnyCustomOption(rules)) {
      const result = computeCustom(rules, custom && typeof custom === 'object' ? custom : {});
      if (result.errors.length > 0) {
        return NextResponse.json({ error: result.errors[0] }, { status: 400 });
      }
      serverExtra = result.extraCost;
      serverNote = result.note;
    }
    const freeNote = typeof custom_note === 'string' ? custom_note.trim().slice(0, 500) : '';
    const finalNote = [serverNote, freeNote].filter(Boolean).join(' | ') || null;

    if (reference_image !== null && reference_image !== undefined && !isReferenceImageUrl(reference_image)) {
      return NextResponse.json({ error: 'Foto referensi tidak valid.' }, { status: 400 });
    }
    const safeReference =
      product.is_customizable && product.product_type !== 'RENTAL' && isReferenceImageUrl(reference_image)
        ? reference_image
        : null;

    const safeQty = Math.min(50, Math.max(1, Math.floor(Number(qty)) || 1));

    let cart = await prisma.cart.findUnique({
      where: { user_id: userId },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { user_id: userId },
      });
    }

    const newItem = await prisma.cartItem.create({
      data: {
        cart_id: cart.cart_id,
        product_id: product.product_id,
        variant_id: resolvedVariantId,
        qty: safeQty,
        custom_note: finalNote,
        extra_cost: serverExtra,
        reference_image: safeReference,
        rental_start: rental_start ? new Date(`${rental_start}T00:00:00.000Z`) : null,
        rental_end: rental_end ? new Date(`${rental_end}T00:00:00.000Z`) : null,
      },
    });

    return NextResponse.json(
      { message: 'Berhasil ditambahkan ke keranjang.', item: newItem },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST Cart error:', error);
    return NextResponse.json({ error: 'Gagal menambahkan produk ke keranjang.' }, { status: 500 });
  }
}