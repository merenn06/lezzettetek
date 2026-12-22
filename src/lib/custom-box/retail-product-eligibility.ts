import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from './defaults';
import { isRetailStoreProduct } from '@/lib/products/retail-store';
import type { Product, ProductCategory } from '@/types/product';

const EXCLUDED_CATEGORY_SLUGS = new Set(['taze-enginar']);

const MULTI_PACK_SLUG_PREFIXES = [
  '4-adet-',
  '4_adet_',
  '4lu-enginar',
  'urun-3-adet-',
  'urun-4-adet-',
  '4-sevketibostan',
  '4-borulce',
  '4lu-enginar-4-adet',
];

export const CUSTOM_BOX_FRESH_ARTICHOKE_SLUGS = [
  'urun-20-taze-enginar',
  'urun-30-taze-enginar',
  'urun-50-taze-enginar',
  'urun-100-taze-enginar',
] as const;

function normalizeText(value: string): string {
  return value.trim().toLocaleLowerCase('tr-TR');
}

export function isFreshArtichokeRetailSlug(slug: string): boolean {
  return CUSTOM_BOX_FRESH_ARTICHOKE_SLUGS.includes(
    normalizeText(slug) as (typeof CUSTOM_BOX_FRESH_ARTICHOKE_SLUGS)[number]
  );
}

/** Admin toplu ekleme: tekli kavanoz adayları (kampanya / çoklu paket hariç). */
export function isEligibleJarCatalogSourceProduct(
  product: Pick<Product, 'id' | 'name' | 'slug' | 'sales_channel' | 'is_active'> & {
    category?: ProductCategory | null;
  }
): boolean {
  if (product.is_active === false) return false;
  if (!isRetailStoreProduct(product)) return false;

  const slug = product.slug?.trim() ?? '';
  if (
    !slug ||
    slug === 'system-custom-box' ||
    String(product.id) === CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID
  ) {
    return false;
  }

  if (isFreshArtichokeRetailSlug(slug)) return false;
  if (slug === '9-kavanoz-lezzet-paketi') return false;

  const categorySlug = product.category?.slug?.trim();
  if (categorySlug && EXCLUDED_CATEGORY_SLUGS.has(categorySlug)) {
    return false;
  }

  const slugNorm = normalizeText(slug);
  if (MULTI_PACK_SLUG_PREFIXES.some((prefix) => slugNorm.startsWith(prefix))) {
    return false;
  }
  if (/^4[-_](adet|lu)/.test(slugNorm)) {
    return false;
  }

  const nameNorm = normalizeText(product.name?.trim() ?? '');
  const leadingAdet = nameNorm.match(/^(\d+)\s*adet\b/u);
  if (leadingAdet) {
    const count = Number(leadingAdet[1]);
    if (Number.isFinite(count) && count > 1) {
      return false;
    }
  }

  return true;
}

export function isEligibleFreshAddonSourceProduct(
  product: Pick<Product, 'slug' | 'sales_channel' | 'is_active'>
): boolean {
  if (product.is_active === false) return false;
  if (!isRetailStoreProduct(product)) return false;
  return isFreshArtichokeRetailSlug(product.slug ?? '');
}