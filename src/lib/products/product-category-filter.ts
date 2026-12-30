import type { Product } from '@/types/product';

export type CategoryFilterId = 'all' | string;

export function parseCategoryFilterParam(value: string | null | undefined): CategoryFilterId {
  const trimmed = value?.trim();
  if (!trimmed || trimmed === 'all') return 'all';
  return trimmed;
}

const SLUG_CATEGORY_FALLBACK: Record<string, string> = {
  'urun-tekli-enginar-tursusu': 'tursular',
};

export function productMatchesCategoryFilter(
  product: Pick<Product, 'category' | 'slug'>,
  filter: CategoryFilterId
): boolean {
  if (filter === 'all') return true;
  if (product.category?.slug === filter) return true;
  const slug = product.slug?.trim();
  return Boolean(slug && SLUG_CATEGORY_FALLBACK[slug] === filter);
}
