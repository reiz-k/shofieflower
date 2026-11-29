import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ProductDetailClient from '@/components/ProductDetailClient';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const productId = Number(id);

  if (isNaN(productId)) {
    notFound();
  }

  const [session, product] = await Promise.all([
    getSession(),
    prisma.product.findUnique({
      where: { product_id: productId },
      include: {
        category: true,
        variants: {
          orderBy: { variant_id: 'asc' },
        },
      },
    }),
  ]);

  if (!product) {
    notFound();
  }

  const serializedProduct = {
    product_id: product.product_id,
    name: product.name,
    description: product.description,
    product_type: product.product_type,
    base_price: Number(product.price),
    stock: product.stock_availability,
    is_customizable: product.is_customizable,
    custom_rules: product.custom_rules,
    image_url: product.image,
    category: { name: product.category.name },
    variants: product.variants.map((v) => ({
      variant_id: v.variant_id,
      size_label: v.size_or_type,
      additional_price: Number(v.additional_price),
      stock: v.stock_qty,
    })),
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      <Navbar user={session} />
      <main className="flex-1">
        <ProductDetailClient product={serializedProduct} isLoggedIn={Boolean(session)} />
      </main>
      <Footer />
    </div>
  );
}