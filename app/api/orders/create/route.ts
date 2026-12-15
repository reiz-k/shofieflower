import { NextResponse } from 'next/server';
import { dayGap, MIN_RENTAL_GAP_DAYS, MIN_RENTAL_MESSAGE } from '@/lib/rental';
import { itemNeedsReview } from '@/lib/order-review';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { computeShippingCost } from '@/lib/shipping';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }

    const userId = Number(session.user_id);
    const body = await req.json();
    const {
      recipient_name,
      recipient_phone,
      delivery_method = 'DELIVERY',
      delivery_address = '',
      dest_lat,
      dest_lng,
      delivery_date,
    } = body;

    if (!recipient_name || !recipient_phone) {
      return NextResponse.json(
        { error: 'Nama penerima dan nomor WhatsApp wajib diisi.' },
        { status: 400 }
      );
    }

    if (delivery_method === 'DELIVERY') {
      if (!delivery_address || typeof dest_lat !== 'number' || typeof dest_lng !== 'number') {
        return NextResponse.json(
          { error: 'Alamat lengkap dan titik lokasi pengiriman di peta wajib ditentukan.' },
          { status: 400 }
        );
      }
    }

    const cart = await prisma.cart.findUnique({
      where: { user_id: userId },
      include: {
        items: {
          include: {
            product: { include: { variants: true } },
            variant: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return NextResponse.json({ error: 'Keranjang belanja Anda kosong.' }, { status: 400 });
    }

    let shippingCost = 0;
    let distanceKm = 0;
    if (delivery_method === 'DELIVERY') {
      const shippingCalc = await computeShippingCost(Number(dest_lat), Number(dest_lng));
      shippingCost = shippingCalc.shippingCost;
      distanceKm = shippingCalc.billedDistanceKm;
    }

    const createdOrder = await prisma.$transaction(async (tx) => {
      let itemsSubtotal = 0;

      const preparedItems: Array<{
        product_id: number;
        variant_id: number | null;
        qty: number;
        price: number;
        extra_cost: number;
        subtotal: number;
        custom_note: string | null;
        reference_image: string | null;
        is_rental: boolean;
        is_custom: boolean;
        is_preorder: boolean;
        rental_start: Date | null;
        rental_end: Date | null;
      }> = [];

      for (const item of cart.items) {
        const basePrice = Number(item.product.price);
        const customExtra = Number(item.extra_cost);

        let rentalDays = 1;
        const isRental = item.product.product_type === 'RENTAL';
        let targetVariantId = item.variant_id;
        let variantExtra = 0;

        if (isRental) {
          if (!item.rental_start || !item.rental_end) {
            throw new Error(`Jadwal sewa untuk "${item.product.name}" belum lengkap.`);
          }

          const targetVariant = item.variant || item.product.variants[0];
          if (!targetVariant) {
            throw new Error(`Varian sewa untuk "${item.product.name}" tidak tersedia.`);
          }
          targetVariantId = targetVariant.variant_id;
          variantExtra = Number(targetVariant.additional_price);

          if (dayGap(item.rental_start.toISOString(), item.rental_end.toISOString()) < MIN_RENTAL_GAP_DAYS) {
            throw new Error(`"${item.product.name}": ${MIN_RENTAL_MESSAGE}`);
          }

          const startDate = new Date(item.rental_start);
          const endDate = new Date(item.rental_end);
          const diff = endDate.getTime() - startDate.getTime();
          rentalDays = Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1);

          const physicalStock = targetVariant.stock_qty;
          const overlappingCount = await tx.rentalBooking.count({
            where: {
              variant_id: targetVariantId,
              status: { in: ['RESERVED', 'ACTIVE', 'LAUNDRY'] },
              AND: [
                { start_date: { lte: endDate } },
                { laundry_until_date: { gte: startDate } },
              ],
            },
          });

          if (physicalStock - overlappingCount < item.qty) {
            throw new Error(
              `Maaf, stok unit sewa "${item.product.name}" baru saja terisi pada tanggal tersebut.`
            );
          }
        } else if (item.product.product_type === 'READY_STOCK') {
          const availableStock = item.variant
            ? item.variant.stock_qty
            : item.product.stock_availability;
          if (availableStock < item.qty) {
            throw new Error(`Stok "${item.product.name}" tidak mencukupi.`);
          }
        }

        const unitPrice = isRental ? (basePrice + variantExtra) * rentalDays : basePrice;
        const rowSubtotal = (unitPrice + customExtra) * item.qty;
        itemsSubtotal += rowSubtotal;

        preparedItems.push({
          product_id: item.product_id,
          variant_id: targetVariantId,
          qty: item.qty,
          price: unitPrice,
          extra_cost: customExtra,
          subtotal: rowSubtotal,
          custom_note: item.custom_note,
          reference_image: item.reference_image,
          is_rental: isRental,
          is_custom: Boolean(item.product.is_customizable) || customExtra > 0,
          is_preorder: item.product.product_type === 'PRE_ORDER',
          rental_start: item.rental_start,
          rental_end: item.rental_end,
        });
      }

      const grandTotal = itemsSubtotal + shippingCost;
      const invoiceCode = `SF-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

      const fullShippingInfo =
        delivery_method === 'PICKUP'
          ? `[PICKUP TOKO] Penerima: ${recipient_name} (${recipient_phone}) | Jadwal: ${delivery_date || '-'}`
          : `[DELIVERY] ${delivery_address} | Penerima: ${recipient_name} (${recipient_phone}) | Jadwal: ${delivery_date || '-'}`;

      const needsReview = preparedItems.some((i) => itemNeedsReview(i));

      const order = await tx.order.create({
        data: {
          user_id: userId,
          invoice_number: invoiceCode,
          shipping_address: fullShippingInfo,
          customer_lat: delivery_method === 'DELIVERY' ? Number(dest_lat) : null,
          customer_lng: delivery_method === 'DELIVERY' ? Number(dest_lng) : null,
          distance_km: distanceKm,
          shipping_cost: shippingCost,
          total: grandTotal,
          status: needsReview ? 'MENUNGGU_KONFIRMASI' : 'MENUNGGU_PEMBAYARAN',
        },
      });

      for (const pItem of preparedItems) {
        // Jika item sewa dengan qty > 1, pisahkan per unit agar masing-masing punya 1 RentalBooking (relasi 1-to-1)
        const loopCount = pItem.is_rental ? pItem.qty : 1;
        const itemQty = pItem.is_rental ? 1 : pItem.qty;

        for (let i = 0; i < loopCount; i++) {
          const orderItem = await tx.orderItem.create({
            data: {
              order_id: order.order_id,
              product_id: pItem.product_id,
              variant_id: pItem.variant_id,
              qty: itemQty,
              price: pItem.price,
              extra_cost: pItem.extra_cost,
              custom_note: pItem.custom_note,
              reference_image: pItem.reference_image,
              rental_start: pItem.rental_start,
              rental_end: pItem.rental_end,
            },
          });

          if (pItem.is_rental && pItem.variant_id && pItem.rental_start && pItem.rental_end) {
            const laundryUntil = new Date(pItem.rental_end);
            laundryUntil.setUTCDate(laundryUntil.getUTCDate() + 1);

            await tx.rentalBooking.create({
              data: {
                order_item_id: orderItem.order_item_id,
                variant_id: pItem.variant_id,
                start_date: pItem.rental_start,
                end_date: pItem.rental_end,
                laundry_until_date: laundryUntil,
                status: 'RESERVED',
              },
            });
          }
        }
      }

      await tx.cartItem.deleteMany({
        where: { cart_id: cart.cart_id },
      });

      return order;
    });

    return NextResponse.json(
      {
        message: 'Pesanan berhasil dibuat.',
        order_id: createdOrder.order_id,
        invoice_number: createdOrder.invoice_number,
        total_amount: Number(createdOrder.total),
        needs_review: createdOrder.status === 'MENUNGGU_KONFIRMASI',
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Create Order error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'Gagal memproses pesanan.' },
      { status: 400 }
    );
  }
}