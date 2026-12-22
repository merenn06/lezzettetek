export type RetailUnitPriceLabel = 'Adet fiyatı' | 'Birim fiyat';

export type RetailUnitPrice = {
  label: RetailUnitPriceLabel;
  amount: number;
};

type UnitPriceProduct = {
  name: string;
  description?: string | null;
  price: number;
};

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

  if (jars <= 0) return null;
  return { label: 'Birim fiyat', amount: price / jars };
}
