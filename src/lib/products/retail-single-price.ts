/**
 * Tekli perakende fiyatı, eşleşen hazır paketin güncel fiyatından türetilir.
 * Paket fiyatı 1.000 TL üzerindeyse paket/adet + 25 TL, değilse + 10 TL.
 * Sonuç en yakın 5 TL'ye yuvarlanır. Taze enginar ve paket fiyatları değişmez.
 */
export type RetailSinglePackReference = {
  packSlug: string;
  packQuantity: number;
};

export const RETAIL_SINGLE_PACK_REFERENCE: Record<string, RetailSinglePackReference> = {
  'urun-tek-enginar': { packSlug: '4lu-enginar-4-adet', packQuantity: 4 },
  'urun-tekli-bamya-tursusu': { packSlug: 'urun-3-adet-bamya-tursusu', packQuantity: 3 },
  'urun-bezelye': { packSlug: '4_adet_bezelye', packQuantity: 3 },
  'urun-borulce': { packSlug: '4-borulce', packQuantity: 3 },
  'urun-buyuk-sapli-kalp': { packSlug: '4-adet-sapli-buyuk-kalp', packQuantity: 3 },
  'byk-sapsz-enginar-kalbi': { packSlug: '4_adet_buyuk_sapsiz_kalp', packQuantity: 3 },
  'urun-ithal-enginar': { packSlug: '4-adet-buyuk-enginar', packQuantity: 3 },
  'urun-domates-biber-sos': { packSlug: '4-adet-dogranmis-domates-ve-biber', packQuantity: 3 },
  'urun-domates-sos': { packSlug: '4-adet-domates-sos', packQuantity: 3 },
  'urun-tekli-erik-tursusu': { packSlug: 'urun-3-adet-erik-tursusu', packQuantity: 3 },
  'urun-tombul-bamya': { packSlug: '4_adet_bamya', packQuantity: 3 },
  'urun-garnitur': { packSlug: '4-adet-garnitur', packQuantity: 3 },
  'urun-tekli-karisik-tursu': { packSlug: 'urun-3-adet-karisik-tursu', packQuantity: 3 },
  'urun-kereviz': { packSlug: '4-adet-kereviz', packQuantity: 3 },
  'urun-kucuk-enginar-ithal': { packSlug: '4-adet-kol-kucuk-enginar', packQuantity: 3 },
  'urun-tekli-pancar-tursusu': { packSlug: 'urun-3-adet-pancar-tursusu', packQuantity: 3 },
  'urun-sapsiz-kalp': { packSlug: '4adet_sapsiz_kucuk_kalp', packQuantity: 3 },
  'urun-sevketibostan': { packSlug: '4-sevketibostan', packQuantity: 3 },
  'urun-tekli-misir': { packSlug: 'urun-4-adet-misir', packQuantity: 4 },
  'urun-tekli-sarimsak-tursusu': { packSlug: 'urun-4-adet-sarimsak-tursusu', packQuantity: 4 },
  'tekli-enginar-salatasi': { packSlug: 'soslu-enginar', packQuantity: 4 },
  'urun-tekli-jalapeno-tursusu': { packSlug: 'urun-4-adet-jalapeno-biber-tursusu', packQuantity: 4 },
  'urun-tekli-marine-enginar': { packSlug: 'kapyali-marine-enginar', packQuantity: 4 },
  'urun-tekli-korili-marine-enginar': { packSlug: 'korili-marine-enginar', packQuantity: 4 },
  'urun-tekli-kucuk-baklali-enginar': { packSlug: 'urun-4-adet-kucuk-baklali-enginar', packQuantity: 4 },
  'urun-tekli-isli-enginar-kalbi': { packSlug: 'isli-enginar-kalbi', packQuantity: 4 },
  'urun-sarimsak': { packSlug: '4-adet-sarimsak', packQuantity: 4 },
  'urun-tekli-kornison-tursusu': { packSlug: 'urun-3-adet-kornison-tursusu', packQuantity: 3 },
};

export function roundToNearestFiveLira(amount: number): number {
  return Math.round(amount / 5) * 5;
}

export function singlePriceFromPack(packPrice: number, packQuantity: number): number {
  const addon = packPrice > 1000 ? 25 : 10;
  return roundToNearestFiveLira(packPrice / packQuantity + addon);
}

type PricedProduct = {
  slug?: string | null;
  price?: number | string | null;
};

export function applyRetailSinglePrices<T extends PricedProduct>(products: T[]): T[] {
  const packPriceBySlug = new Map<string, number>();
  for (const product of products) {
    const slug = product.slug?.trim();
    if (!slug) continue;
    const price = Number(product.price);
    if (Number.isFinite(price)) packPriceBySlug.set(slug, price);
  }

  return products.map((product) => {
    const slug = product.slug?.trim();
    const reference = slug ? RETAIL_SINGLE_PACK_REFERENCE[slug] : undefined;
    if (!reference) return product;
    const packPrice = packPriceBySlug.get(reference.packSlug);
    if (typeof packPrice !== 'number') return product;
    const price = singlePriceFromPack(packPrice, reference.packQuantity);
    if (!Number.isFinite(price) || price === Number(product.price)) return product;
    return { ...product, price };
  });
}
