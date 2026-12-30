/**
 * Ürün kartındaki şehir kuşağının tek kaynağı.
 * Eşleştirme yalnızca slug ile yapılır; listede olmayan üründe kuşak çıkmaz.
 * Veritabanındaki `origin` alanından bağımsızdır.
 */
export type ProductCity =
  | 'AYDIN'
  | 'BALIKESİR'
  | 'İZMİR'
  | 'KASTAMONU'
  | 'ADANA'
  | 'SİİRT'
  | 'AFYON'
  | 'ADAPAZARI';

const SLUGS_BY_CITY: Record<ProductCity, readonly string[]> = {
  AYDIN: [
    // Yerli taze enginar (ithal taze enginarlarda kuşak gösterilmez)
    'urun-25-adet-yerli-enginar',
    'urun-50-adet-yerli-enginar',
    // Kavanoz enginar
    'urun-ithal-enginar',
    'urun-kucuk-enginar-ithal',
    'urun-besli-enginar',
    'urun-tek-enginar',
    'dogranmis_enginar',
    '4-adet-5li-enginar',
    '4-adet-buyuk-enginar',
    '4-adet-kol-kucuk-enginar',
    '4lu-enginar-4-adet',
    '4-adet-dogranmis-enginar',
    '4-adet-yagli-marine-enginar',
    'besli-enginar-2li',
    'buyuk-enginar-2li',
    'kucuk-enginar-2li',
    'dortlu-sofralik-2li',
    'yemeklik-enginar-2li',
    // Enginar kalbi
    'urun-buyuk-sapli-kalp',
    'byk-sapsz-enginar-kalbi',
    'urun-sapsiz-kalp',
    '4_adet_buyuk_sapsiz_kalp',
    '4-adet-sapli-buyuk-kalp',
    '4adet_sapsiz_kucuk_kalp',
    'buyuk-enginar-kalbi-2li',
    'kucuk-enginar-kalbi-2li',
    'sapli-enginar-kalbi-2li',
    'soslu-enginarkalbi',
    'tek-lezzet-soslu-kalp',
    'urun-turbo-yagli-kalp',
    // Enginar salatası
    'tekli-enginar-salatasi',
    'urun-tekli-enginar-kalbi-salatasi',
    'soslu-enginar',
    '4-adet-bebek-enginar-salatasi',
    'salata-2li',
    'kalp-salata',
    'urun-enginarsalatasi',
    'urun-enginar-salatasi-600g',
    'urun-enginar-salatasi-800g',
    'urun-turbo-enginar-salatasi',
    // Baklalı enginar ve bakla
    'urun-tekli-kucuk-baklali-enginar',
    'urun-tekli-buyuk-baklali-enginar',
    '4-adet-kucuk-baklali-enginar',
    'urun-4-adet-kucuk-baklali-enginar',
    'urun-3-adet-baklali-enginar',
    'urun-baklalıenginar',
    'urun-buyuk-boy-baklali-enginar',
    'urun-teklibakla',
    'urun-bakla',
    'urun-buyuk-ic-bakla',
    // Damıtılmış enginar suyu
    'urun-enginar-damitma-suyu-1lt',
    'tek-lezzet-enginar-damitma-suyu',
    '995-enginar-damitma-4',
    // Enginar turşusu
    'urun-tekli-enginar-tursusu',
  ],
  BALIKESİR: [
    'urun-tombul-bamya',
    '4_adet_bamya',
    'bamya-2li',
    'urun-tekli-bamya-tursusu',
    'urun-3-adet-bamya-tursusu',
    'urun-domates-sos',
    '4-adet-domates-sos',
    'domates-sosu-2li',
    'urun-domates-biber-sos',
    '4-adet-dogranmis-domates-ve-biber',
    'menemen-sosu-2li',
    'urun-kapya-biberli-domates-salcasi',
    'urun-4-adet-domates-salcasi',
    'urun-besli-domates-salcasi',
  ],
  İZMİR: [
    'urun-kereviz',
    'urun-dogranmis-kereviz',
    '4-adet-kereviz',
    'kereviz-2li',
    'urun-garnitur',
    '4-adet-garnitur',
    'garnitur-2li',
    'urun-bezelye',
    '4_adet_bezelye',
    'bezelye-2li',
    'urun-sevketibostan',
    '4-sevketibostan',
    'sevketibostan-2li',
    'urun-borulce',
    '4-borulce',
    'borulce-2li',
    'urun-tekli-misir',
    'urun-4-adet-misir',
    '995-misir-5',
    // Enginar kuralının istisnaları
    'urun-tekli-marine-enginar',
    'kapyali-marine-enginar',
    'urun-tekli-korili-marine-enginar',
    'korili-marine-enginar',
    'urun-tekli-isli-enginar-kalbi',
    'isli-enginar-kalbi',
  ],
  KASTAMONU: [
    'urun-sarimsak',
    '4-adet-sarimsak',
    'sarımsak-2li',
    'urun-tekli-sarimsak-tursusu',
    'urun-4-adet-sarimsak-tursusu',
  ],
  ADANA: [
    'urun-tekli-ceyhan-aci-biber-tursusu',
    'urun-4-adet-aci-biber-tursusu',
    'urun-tekli-jalapeno-tursusu',
    'urun-4-adet-jalapeno-biber-tursusu',
    'urun-tekli-karisik-tursu',
    'urun-3-adet-karisik-tursu',
    'urun-tekli-kornison-tursusu',
    'urun-3-adet-kornison-tursusu',
    'urun-tekli-pancar-tursusu',
    'urun-3-adet-pancar-tursusu',
    'urun-tekli-erik-tursusu',
    'urun-3-adet-erik-tursusu',
    'urun-enginar-tursusu',
  ],
  SİİRT: ['urun-uzum-pekmezi'],
  AFYON: ['urun-kabak-puresi'],
  ADAPAZARI: ['urun-vakumlu-balkabagi'],
};

const CITY_BY_SLUG = new Map<string, ProductCity>(
  (Object.entries(SLUGS_BY_CITY) as Array<[ProductCity, readonly string[]]>).flatMap(
    ([city, slugs]) => slugs.map((slug): [string, ProductCity] => [slug, city])
  )
);

export function getProductCity(product: { slug?: string | null }): ProductCity | null {
  const slug = product.slug?.trim();
  return (slug && CITY_BY_SLUG.get(slug)) || null;
}
