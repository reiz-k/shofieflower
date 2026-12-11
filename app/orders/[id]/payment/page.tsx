import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import OrderPaymentClient from '@/components/OrderPaymentClient';

export default async function OrderPaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect('/login');
  }

  const { id } = await params;
  const orderId = Number(id);

  if (isNaN(orderId)) {
    notFound();
  }

  const order = await prisma.order.findUnique({
    where: { order_id: orderId },
    include: {
      user: true,
      items: {
        include: {
          product: true,
          variant: true,
        },
      },
      payment: true,
    },
  });

  if (!order || order.user_id !== Number(session.user_id)) {
    notFound();
  }

  if (order.status === 'MENUNGGU_KONFIRMASI') {
    redirect('/orders');
  }

  const serializedOrder = {
    order_id: order.order_id,
    invoice_number: order.invoice_number,
    recipient_name: order.user.name,
    recipient_phone: order.user.phone,
    delivery_method: order.shipping_address.startsWith('[PICKUP') ? 'PICKUP' : 'DELIVERY',
    delivery_address: order.shipping_address,
    shipping_cost: Number(order.shipping_cost),
    total_amount: Number(order.total),
    status: order.status,
    items: order.items.map((item) => ({
      order_item_id: item.order_item_id,
      qty: item.qty,
      subtotal: (Number(item.price) + Number(item.extra_cost)) * item.qty,
      custom_note: item.custom_note,
      product_name: item.product.name,
      variant_label: item.variant ? item.variant.size_or_type : null,
    })),
    payment: order.payment
      ? {
          payment_id: order.payment.payment_id,
          payment_url: order.payment.qris_url,
          status: order.payment.status,
          external_reference: order.payment.doku_transaction_id,
        }
      : null,
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <OrderPaymentClient
        order={serializedOrder}
        dokuScriptUrl={
          (process.env.DOKU_API_URL || '').includes('sandbox')
            ? 'https://sandbox.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js'
            : process.env.DOKU_API_URL
            ? 'https://jokul.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js'
            : 'https://sandbox.doku.com/jokul-checkout-js/v1/jokul-checkout-1.0.0.js'
        }
      />
    </div>
  );
}