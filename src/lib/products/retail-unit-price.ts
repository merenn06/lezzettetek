export type RetailUnitPriceLabel = 'Adet fiyatı';

export type RetailUnitPrice = {
  label: RetailUnitPriceLabel;
  amount: number;
  pieceCountLabel?: string;
};

type UnitPriceProduct = {
  slug?: string | null;
  name: string;
  description?: string | null;
  price: number;
};

type SlugPieceConfig = {
  divisor: number;
  pieceCountLabel: string;
};

const SLUG_PIECE_CONFIG: Record<string, SlugPieceConfig> = {
  'urun-ithal-enginar': { divisor: 7, pieceCountLabel: '7 adet' },
  'urun-kucuk-enginar-ithal': { divisor: 6, pieceCountLabel: '6 adet' },
  'urun-besli-enginar': { divisor: 5, pieceCountLabel: '5 adet' },
  'urun-tek-enginar': { divisor: 4, pieceCountLabel: '4 adet' },
  dogranmis_enginar: { divisor: 7, pieceCountLabel: '7 adet' },
  'urun-tekli-kucuk-baklali-enginar': { divisor: 3, pieceCountLabel: '3 adet' },
  'urun-tekli-buyuk-baklali-enginar': { divisor: 4, pieceCountLabel: '4 adet' },
  'urun-buyuk-sapli-kalp': { divisor: 8, pieceCountLabel: '7-8 adet' },
  'byk-sapsz-enginar-kalbi': { divisor: 14, pieceCountLabel: '13-14 adet' },
  'urun-sapsiz-kalp': { divisor: 11, pieceCountLabel: '10-11 adet' },
  'urun-kereviz': { divisor: 6, pieceCountLabel: '6 adet' },
  'urun-dogranmis-kereviz': { divisor: 7, pieceCountLabel: '7 adet' },
};

const SLUG_VOLUME_CC: Record<string, string> = {
  'urun-enginar-damitma-suyu-1lt': '1000cc',
  'urun-kapya-biberli-domates-salcasi': '660cc',
  'urun-tekli-misir': '425cc',
  'urun-borulce': '660cc',
  'urun-sevketibostan': '660cc',
  'urun-kabak-puresi': '425cc',
  'urun-tekli-enginar-tursusu': '425cc',
  'urun-tekli-bamya-tursusu': '660cc',
  'urun-tekli-sarimsak-tursusu': '425cc',
  'urun-tekli-karisik-tursu': '660cc',
  'urun-tekli-ceyhan-aci-biber-tursusu': '660cc',
  'urun-tekli-kornison-tursusu': '660cc',
  'urun-tekli-jalapeno-tursusu': '425cc',
  'urun-tekli-pancar-tursusu': '660cc',
  'urun-uzum-pekmezi': '660cc',
  'urun-teklibakla': '425cc',
  'tekli-enginar-salatasi': '425cc',
  'urun-tekli-enginar-kalbi-salatasi': '425cc',
};

/** Ürün açıklamasındaki veya slug haritasındaki kavanoz hacmini (örn. "1000cc") döndürür. */
export function getRetailProductVolumeLabel(product: {
  slug?: string | null;
  description?: string | null;
}): string | null {
  const slug = product.slug?.trim();
  if (slug && SLUG_VOLUME_CC[slug]) return SLUG_VOLUME_CC[slug];
  const description = product.description ?? '';
  const match = description.match(/(\d+)\s*cc\b/iu);
  return match ? `${match[1]}cc` : null;
}

/** Enginar kavanozlarında (taze enginar ve enginar suyu hariç) menşei Aydın gösterilir. */
export function getRetailProductOrigin(product: {
  name?: string | null;
  slug?: string | null;
  origin?: string | null;
}): string | null {
  const explicit = product.origin?.trim();
  if (explicit) return explicit;
  const text = `${product.name ?? ''} ${product.slug ?? ''}`;
  if (!/enginar/iu.test(text)) return null;
  if (/taze[\s_-]*enginar|dam[ıi]t/iu.test(text)) return null;
  return 'Aydın';
}

function normalize(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** Taze enginar paketinde adet, kavanoz sayısı değil. */
function freshArtichokeCount(name: string, description: string): number | null {
  const fromDescription = description.match(/(\d+)\s*adet\s+soyulmuş\s+taze/iu);
  if (fromDescription) {
    const count = Number(fromDescription[1]);
    return count > 0 ? count : null;
  }

  if (!/taze\s+enginar/iu.test(name)) return null;
  const fromName = name.match(/^(\d+)\s*adet\b/iu);
  if (!fromName) return null;
  const count = Number(fromName[1]);
  return count > 0 ? count : null;
}

/**
 * Kavanoz içindeki kesin enginar adedi.
 * "Adet (yaklaşık)" aralığı tahmin sayılır ve kullanılmaz.
 */
function exactArtichokesPerJar(description: string): number | null {
  const perJar = description.match(/Her Kavanozda:\s*(\d+)\s*adet\s+enginar/iu);
  if (perJar) {
    const count = Number(perJar[1]);
    return count > 0 ? count : null;
  }

  const contents = description.match(/Kavanoz İçeriği:\s*(\d+)\s*Adet\s+Enginar\b/iu);
  if (contents) {
    const count = Number(contents[1]);
    return count > 0 ? count : null;
  }

  if (/Adet\s*\(\s*yaklaşık\s*\)/iu.test(description)) return null;

  const exact = description.match(/\bAdet\s*:\s*(\d+)\b/iu);
  if (!exact) return null;
  const count = Number(exact[1]);
  return count > 0 ? count : null;
}

function packCount(name: string, description: string): number {
  const fromName = name.match(/^(\d+)\s*adet\b/iu);
  if (fromName) {
    const count = Number(fromName[1]);
    if (count > 0) return count;
  }

  const fromPackage = description.match(/Paket İçeriği:\s*(\d+)\s*adet/iu);
  if (fromPackage) {
    const count = Number(fromPackage[1]);
    if (count > 0) return count;
  }

  const fromJarTotal = description.match(/Toplam\s+(\d+)\s*kavanoz/iu);
  if (fromJarTotal) {
    const count = Number(fromJarTotal[1]);
    if (count > 1) return count;
  }

  return 1;
}

function usesArtichokePiecePrice(name: string): boolean {
  if (!/enginar/iu.test(name)) return false;
  if (/salata|yemeklik|doğran|dogran|damıt|damit/iu.test(name)) return false;
  return true;
}

export function getRetailUnitPrice(product: UnitPriceProduct): RetailUnitPrice | null {
  const price = Number(product.price);
  if (!Number.isFinite(price) || price < 0) return null;

  const slug = product.slug?.trim();
  const slugConfig = slug ? SLUG_PIECE_CONFIG[slug] : undefined;
  if (slugConfig) {
    return {
      label: 'Adet fiyatı',
      amount: price / slugConfig.divisor,
      pieceCountLabel: slugConfig.pieceCountLabel,
    };
  }

  const name = normalize(product.name || '');
  const description = normalize(product.description || '');
  const freshCount = freshArtichokeCount(name, description);

  if (freshCount) {
    return { label: 'Adet fiyatı', amount: price / freshCount };
  }

  const jars = packCount(name, description);
  if (usesArtichokePiecePrice(name)) {
    const perJar = exactArtichokesPerJar(description);
    if (perJar) {
      return { label: 'Adet fiyatı', amount: price / (perJar * jars) };
    }
  }

  return null;
}
