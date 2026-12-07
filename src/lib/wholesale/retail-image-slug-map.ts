import type { Product } from '@/types/product';

/**
 * Toptan katalog slug → perakende tek ürün slug (güvenilir eşleme).
 * Görseller perakende ürün kaydından okunur; admin güncellemesi otomatik yansır.
 */
export const WHOLESALE_TO_RETAIL_IMAGE_SLUG: Record<string, string> = {
  'buyuk-enginar-3-koli-36-adet': 'urun-ithal-enginar',
  'enginar-100-adet': 'urun-100-taze-enginar',
  'enginar-50-adet': 'urun-50-taze-enginar',
  '5li-enginar-3-koli-36-adet': 'urun-besli-enginar',
  '4lu-sofralik-enginar-3-koli-36-adet': 'urun-tek-enginar',
  'kucuk-enginar-3-koli-36-adet': 'urun-kucuk-enginar-ithal',
  'domates-sos-3-koli-36-adet': 'urun-domates-sos',
  'domates-biber-sos-3-koli-36-adet': 'urun-domates-biber-sos',
  'ev-yapimi-sultani-bamya-3-koli-36-adet': 'urun-tombul-bamya',
  'kucuk-sapsiz-enginar-kalbi-3-koli-36-adet': 'urun-sapsiz-kalp',
  'dogranmis-enginar-3-koli-36-adet': 'dogranmis_enginar',
  'ev-yapimi-garnitur-3-koli-36-adet': 'urun-garnitur',
  'kereviz-3-koli-36-adet': 'urun-kereviz',
  'buyuk-sapsiz-enginar-kalbi-3-koli-36-adet': 'byk-sapsz-enginar-kalbi',
  'marine-edilmis-sarimsak-3-koli-36-adet': 'urun-sarimsak',
  'ev-yapimi-bezelye-3-koli-36-adet': 'urun-bezelye',
  'buyuk-sapli-enginar-kalbi-3-koli-36-adet': 'urun-buyuk-sapli-kalp',
  'toptan-sevketibostan': 'urun-sevketibostan',
  'toptan-borulce': 'urun-borulce',
};

export type WholesaleImageMergeResult = {
  products: Product[];
  unmatchedSlugs: string[];
  missingRetailSlugs: string[];
};

export function mergeWholesaleWithRetailImages(
  wholesaleProducts: Product[],
  retailProducts: Product[]
): WholesaleImageMergeResult {
  const retailBySlug = new Map(retailProducts.map((p) => [p.slug, p]));
  const unmatchedSlugs: string[] = [];
  const missingRetailSlugs: string[] = [];

  const products = wholesaleProducts.map((wholesale) => {
    const retailSlug = WHOLESALE_TO_RETAIL_IMAGE_SLUG[wholesale.slug];
    if (!retailSlug) {
      unmatchedSlugs.push(wholesale.slug);
      return wholesale;
    }

    const retail = retailBySlug.get(retailSlug);
    if (!retail) {
      missingRetailSlugs.push(`${wholesale.slug} → ${retailSlug}`);
      return wholesale;
    }

    const image_url = retail.image_url?.trim() ? retail.image_url : wholesale.image_url;
    const image_url_2 = retail.image_url_2?.trim() ? retail.image_url_2 : null;

    return {
      ...wholesale,
      image_url,
      image_url_2,
    };
  });

  return { products, unmatchedSlugs, missingRetailSlugs };
}