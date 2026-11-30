import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slugify';

export { slugify };

/** Slug unik: "bunga", "bunga-2", "bunga-3", ... */
export async function uniqueCategorySlug(base: string, ignoreId?: number): Promise<string> {
  const root = base || 'kategori';
  let candidate = root;
  let n = 2;
  for (;;) {
    const clash = await prisma.category.findUnique({ where: { slug: candidate } });
    if (!clash || clash.category_id === ignoreId) return candidate;
    candidate = `${root}-${n++}`;
  }
}
