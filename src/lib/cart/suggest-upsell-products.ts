import { filterRetailStoreProducts } from '@/lib/products/retail-store';
import { FREE_SHIPPING_THRESHOLD } from '@/lib/shipping';
import type { Product } from '@/types/product';

const DEFAULT_MAX = 3;

function isSellableRetail(product: Product): boolean {
  if (!filterRetailStoreProducts([product]).length) return false;
  if (product.is_active === false) return false;
  const stock = Number(product.stock);
  if (!Number.isFinite(stock) || stock <= 0) return false;
  const price = Number(product.price);
  return Number.isFinite(price) && price > 0;
}

/** Bu ürün sepete eklendiğinde ücretsiz kargo eşiğine ulaşılır mı? */
export function productUnlocksFreeShipping(
  cartEligibleSubtotal: number,
  productPrice: number
): boolean {
  if (cartEligibleSubtotal >= FREE_SHIPPING_THRESHOLD) return false;
  return cartEligibleSubtotal + productPrice >= FREE_SHIPPING_THRESHOLD;
}

/** Aynı ürün hattının farklı adet/paketlerini gruplamak için anahtar. */
export function productUpsellFamilyKey(product: Pick<Product, 'slug' | 'name' | 'category'>): string {
  const categorySlug = product.category?.slug?.trim();
  if (categorySlug === 'taze-enginar') return 'family:taze-enginar';

  const normalizedName = product.name
    .toLocaleLowerCase('tr-TR')
    .replace(/\d+\s*adet/gi, '')
    .replace(/\d+['']li/gi, '')
    .replace(/tek lezzet/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (categorySlug) {
    return `${categorySlug}::${normalizedName}`;
  }

  return product.slug
    .toLocaleLowerCase('tr-TR')
    .replace(/^\d+[-_]?adet[-_]?/, '')
    .replace(/^urun-\d+-/, 'urun-')
    .replace(/\d-koli.*/, '');
}

function cartHasTazeEnginar(cartProducts: Product[]): boolean {
  return cartProducts.some(
    (p) =>
      p.category?.slug === 'taze-enginar' ||
      p.slug.includes('taze-enginar') ||
      /taze enginar/i.test(p.name)
  );
}

function complementaryBoost(product: Product, hasTazeEnginarInCart: boolean): number {
  if (!hasTazeEnginarInCart) return 0;

  const cat = product.category?.slug;
  const name = product.name.toLocaleLowerCase('tr-TR');

  if (cat === 'egenin-zengin-mutfagi' && /garnitür|garnitur|bezelye/.test(name)) {
    return 4;
  }
  if (cat === 'ac-bitir-mezelikler' && /enginar/.test(name) && /salata|soslu/.test(name)) {
    return 4;
  }
  if (/enginar salata|soslu enginar/.test(name)) return 3;

  return 0;
}

function sortScore(
  product: Product,
  opts: {
    freeShippingAlready: boolean;
    remainingForFreeShipping: number;
    categorySet: Set<string>;
    hasTazeEnginar: boolean;
  }
): number {
  let score = 0;
  const comp = complementaryBoost(product, opts.hasTazeEnginar);
  score += comp * 1000;

  if (!opts.freeShippingAlready && opts.remainingForFreeShipping > 0) {
    if (product.price >= opts.remainingForFreeShipping) {
      score += 500 - Math.min(product.price - opts.remainingForFreeShipping, 500);
    }
  }

  if (product.category_id && opts.categorySet.has(product.category_id)) {
    score += 50;
  }

  return score;
}

/**
 * Sepet tamamlayıcı öneri seçimi (saf fonksiyon — test edilebilir).
 */
export function pickCartUpsellProducts(options: {
  catalog: Product[];
  cartProductIds: string[];
  remainingForFreeShipping: number;
  freeShippingAlready: boolean;
  cartCategoryIds?: string[];
  cartProducts?: Product[];
  max?: number;
}): Product[] {
  const {
    catalog,
    cartProductIds,
    remainingForFreeShipping,
    freeShippingAlready,
    cartCategoryIds = [],
    cartProducts = [],
    max = DEFAULT_MAX,
  } = options;

  const inCart = new Set(cartProductIds);
  const cartFamilies = new Set(cartProducts.map((p) => productUpsellFamilyKey(p)));

  const pool = catalog.filter((p) => {
    if (inCart.has(p.id)) return false;
    if (!isSellableRetail(p)) return false;
    if (cartFamilies.has(productUpsellFamilyKey(p))) return false;
    return true;
  });

  if (pool.length === 0) return [];

  const categorySet = new Set(cartCategoryIds.filter(Boolean));
  const hasTazeEnginar = cartHasTazeEnginar(cartProducts);

  const sorted = [...pool].sort((a, b) => {
    const scoreA = sortScore(a, {
      freeShippingAlready,
      remainingForFreeShipping,
      categorySet,
      hasTazeEnginar,
    });
    const scoreB = sortScore(b, {
      freeShippingAlready,
      remainingForFreeShipping,
      categorySet,
      hasTazeEnginar,
    });
    if (scoreA !== scoreB) return scoreB - scoreA;
    return a.price - b.price;
  });

  return sorted.slice(0, max);
}