import type { Product } from '@/types/product';

export type WholesaleCategoryFilterId =
  | 'all'
  | 'taze-enginar'
  | 'kavanoz-enginar'
  | 'enginar-kalpleri'
  | 'ac-bitir-mezelikler'
  | 'tursular'
  | 'egenin-zengin-mutfagi'
  | 'soslar-salcalar';

export const WHOLESALE_CATEGORY_FILTERS: {
  id: WholesaleCategoryFilterId;
  label: string;
}[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'taze-enginar', label: 'Taze Enginar' },
  { id: 'kavanoz-enginar', label: 'Kavanoz Enginar' },
  { id: 'enginar-kalpleri', label: 'Enginar Kalpleri' },
  { id: 'ac-bitir-mezelikler', label: 'Aç Bitir Mezelikler' },
  { id: 'tursular', label: 'Turşular' },
  { id: 'egenin-zengin-mutfagi', label: "Ege'nin Zengin Mutfağı" },
  { id: 'soslar-salcalar', label: 'Soslar ve Salçalar' },
];

/** wholesale_products tablosunda kategori yok; slug bazlı sabit eşleme + isim kuralları. */
const SLUG_CATEGORY_MAP: Record<string, WholesaleCategoryFilterId> = {
  'enginar-100-adet': 'taze-enginar',
  'enginar-50-adet': 'taze-enginar',
  'buyuk-enginar-3-koli-36-adet': 'kavanoz-enginar',
  '5li-enginar-3-koli-36-adet': 'kavanoz-enginar',
  '4lu-sofralik-enginar-3-koli-36-adet': 'kavanoz-enginar',
  'kucuk-enginar-3-koli-36-adet': 'kavanoz-enginar',
  'dogranmis-enginar-3-koli-36-adet': 'kavanoz-enginar',
  'kucuk-sapsiz-enginar-kalbi-3-koli-36-adet': 'enginar-kalpleri',
  'buyuk-sapsiz-enginar-kalbi-3-koli-36-adet': 'enginar-kalpleri',
  'buyuk-sapli-enginar-kalbi-3-koli-36-adet': 'enginar-kalpleri',
  'domates-sos-3-koli-36-adet': 'soslar-salcalar',
  'domates-biber-sos-3-koli-36-adet': 'soslar-salcalar',
  'marine-edilmis-sarimsak-3-koli-36-adet': 'ac-bitir-mezelikler',
  'ev-yapimi-sultani-bamya-3-koli-36-adet': 'egenin-zengin-mutfagi',
  'ev-yapimi-garnitur-3-koli-36-adet': 'egenin-zengin-mutfagi',
  'kereviz-3-koli-36-adet': 'egenin-zengin-mutfagi',
  'ev-yapimi-bezelye-3-koli-36-adet': 'egenin-zengin-mutfagi',
  'toptan-sevketibostan': 'egenin-zengin-mutfagi',
  'toptan-borulce': 'egenin-zengin-mutfagi',
};

function normalizeForMatch(value: string): string {
  return value.toLocaleLowerCase('tr-TR');
}

function resolveCategoryFromText(
  slug: string,
  name: string
): WholesaleCategoryFilterId | null {
  const haystack = normalizeForMatch(`${slug} ${name}`);

  if (/\btursu|turşu|kornişon|jalapeno|pancar/.test(haystack)) {
    return 'tursular';
  }
  if (/enginar kalbi|sapsız|sapsiz|saplı|sapli/.test(haystack) && !/dogranmis|doğranmış/.test(haystack)) {
    return 'enginar-kalpleri';
  }
  if (/(100|50) adet|taze|ithal|vakumlu|soyulmamis|soyulmamış/.test(haystack) && !/koli/.test(haystack)) {
    return 'taze-enginar';
  }
  if (/domates sos|biber sos|salça|salca|sos/.test(haystack) && !/enginar/.test(haystack)) {
    return 'soslar-salcalar';
  }
  if (/sarimsak|sarımsak|marine|meze|salata/.test(haystack)) {
    return 'ac-bitir-mezelikler';
  }
  if (/bamya|bezelye|garnitur|garnitür|kereviz|borulce|börülce|şevket|sevketi|bakla|misir|mısır/.test(haystack)) {
    return 'egenin-zengin-mutfagi';
  }
  if (/enginar/.test(haystack)) {
    return 'kavanoz-enginar';
  }

  return null;
}

export function resolveWholesaleCategory(
  product: Pick<Product, 'slug' | 'name'>
): WholesaleCategoryFilterId {
  const mapped = SLUG_CATEGORY_MAP[product.slug];
  if (mapped) return mapped;

  const inferred = resolveCategoryFromText(product.slug, product.name);
  if (inferred) return inferred;

  return 'kavanoz-enginar';
}

export function productMatchesWholesaleCategory(
  product: Pick<Product, 'slug' | 'name'>,
  filter: WholesaleCategoryFilterId
): boolean {
  if (filter === 'all') return true;
  return resolveWholesaleCategory(product) === filter;
}