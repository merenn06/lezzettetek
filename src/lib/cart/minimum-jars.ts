export const MIN_RETAIL_JARS = 3;

export const SINGLE_JAR_HINT = 'Dilediğiniz ürünlerden en az 3 kavanoz seçebilirsiniz.';

export const JAR_MINIMUM_COMPLETE_LABEL = 'Minimum sipariş adedi tamamlandı!';

/** 4 Al 3 Öde Enginar Salatası. Tek başına alınır; tekli kavanoz şartını tetiklemez. */
const SOSLU_ENGINAR_SLUG = 'soslu-enginar';
const SOSLU_ENGINAR_JARS = 4;

type JarProduct = {
  name?: string | null;
  slug?: string | null;
};

export type JarLine = {
  product: JarProduct;
  quantity: number;
};

export function isFreshArtichokePack(product: JarProduct): boolean {
  const slug = product.slug?.trim() ?? '';
  if (slug.includes('taze-enginar')) return true;
  return /taze\s+enginar/iu.test(product.name ?? '');
}

/** Hazır çoklu paket. Ürün adının başındaki adet, müşterinin aldığı kavanoz sayısıdır. */
export function multiPackJarCount(product: JarProduct): number | null {
  const match = (product.name ?? '').trim().match(/^(\d+)\s*adet\b/iu);
  if (!match) return null;
  const count = Number(match[1]);
  if (!Number.isInteger(count) || count < 2) return null;
  return count;
}

export function isSosluEnginarPack(product: JarProduct): boolean {
  return product.slug?.trim() === SOSLU_ENGINAR_SLUG;
}

export function isSingleJarProduct(product: JarProduct): boolean {
  if (isFreshArtichokePack(product) || isSosluEnginarPack(product)) return false;
  return multiPackJarCount(product) == null;
}

export function jarsInLine(product: JarProduct, quantity: number): number {
  const qty = Math.max(0, Math.floor(quantity) || 0);
  if (qty === 0 || isFreshArtichokePack(product)) return 0;
  if (isSosluEnginarPack(product)) {
    return (multiPackJarCount(product) ?? SOSLU_ENGINAR_JARS) * qty;
  }
  const packJars = multiPackJarCount(product);
  return (packJars ?? 1) * qty;
}

export type JarMinimumState = {
  allowed: boolean;
  deficit: number;
  /** Minimum karşılanmadığında ödeme engeli. Karşılandığında boştur. */
  message: string | null;
  /** Sepette tekli kavanoz varsa şart işler. Yalnızca muaf ürünlerde gizlenir. */
  applies: boolean;
  /** 0–3. Üç parçalı göstergede dolu dilim sayısı. */
  filled: number;
  progressLabel: string | null;
};

const OPEN_JAR_STATE: JarMinimumState = {
  allowed: true,
  deficit: 0,
  message: null,
  applies: false,
  filled: 0,
  progressLabel: null,
};

export function jarMinimumMessage(deficit: number): string | null {
  if (deficit <= 0) return null;
  return `Siparişinizi tamamlamak için ${deficit} kavanoz daha ekleyin.`;
}

/**
 * Tekli kavanozlar karışık seçilebilir. Hazır paketlerin içindeki kavanozlar sayılır.
 * Sepette tekli yoksa (yalnızca hazır paket, taze enginar ve/veya soslu enginar) alışveriş tamamlanabilir.
 */
export function evaluateJarMinimum(lines: JarLine[]): JarMinimumState {
  let jars = 0;
  let singleJars = 0;

  for (const line of lines) {
    const qty = Math.max(0, Math.floor(line.quantity) || 0);
    if (qty === 0 || isFreshArtichokePack(line.product)) continue;
    if (isSosluEnginarPack(line.product)) {
      jars += (multiPackJarCount(line.product) ?? SOSLU_ENGINAR_JARS) * qty;
      continue;
    }
    const packJars = multiPackJarCount(line.product);
    if (packJars) {
      jars += packJars * qty;
    } else {
      jars += qty;
      singleJars += qty;
    }
  }

  if (singleJars === 0) return OPEN_JAR_STATE;

  const deficit = Math.max(0, MIN_RETAIL_JARS - jars);
  const filled = Math.min(MIN_RETAIL_JARS, jars);
  const allowed = deficit === 0;
  return {
    allowed,
    deficit,
    message: jarMinimumMessage(deficit),
    applies: true,
    filled,
    progressLabel: allowed ? JAR_MINIMUM_COMPLETE_LABEL : jarMinimumMessage(deficit),
  };
}
