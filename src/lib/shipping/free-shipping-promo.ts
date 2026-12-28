import {
  evaluateJarMinimum,
  jarsInLine,
  MIN_RETAIL_JARS,
  type JarLine,
} from '@/lib/cart/minimum-jars';
import { formatFreeShippingAnnouncement } from '@/lib/shipping';

/** Kampanya duyurulmadığı için kapalı; standart kargo kuralı geçerlidir. */
export const FREE_SHIPPING_PROMO_ENABLED = false;

/** Kampanyanın son saniyesi (Europe/Istanbul). Sonrasında standart kargo kuralı kendiliğinden döner. */
export const FREE_SHIPPING_PROMO_END = '2026-12-31T23:59:59+03:00';
export const FREE_SHIPPING_PROMO_LABEL = "2027'ye Özel: Kargo Bedava";
/** orders.notes alanına yazılır; ödeme adımları kampanyalı siparişi bununla tanır. */
export const FREE_SHIPPING_PROMO_TAG = 'kargo-bedava-yilbasi-2027';

export const FREE_SHIPPING_PROMO_ANNOUNCEMENT = "🎄 2027'ye ÖZEL: 31 ARALIK'A KADAR KARGO BEDAVA!";
export const FREE_SHIPPING_PROMO_BADGE = "Kargo bedava – 31 Aralık'a kadar";
export const FREE_SHIPPING_PROMO_TRUST_LABEL = "Kargo bedava (31 Aralık'a kadar)";
export const FREE_SHIPPING_PROMO_SINGLE_JAR_HINT =
  "3 kavanoz al, kargo bedava (31 Aralık'a kadar)";
export const FREE_SHIPPING_PROMO_CART_LABEL = 'Kargo bedava 🎉';

/** Bitiş saniyesi kampanyaya dahildir. */
const PROMO_END_EXCLUSIVE_MS = Date.parse(FREE_SHIPPING_PROMO_END) + 1000;

/** Yalnızca sunucuda çağrılır; tarayıcı sonucu /api/shipping/promo üzerinden alır. */
export function isFreeShippingPromoActive(now: Date): boolean {
  if (!FREE_SHIPPING_PROMO_ENABLED) return false;
  return now.getTime() < PROMO_END_EXCLUSIVE_MS;
}

export function freeShippingPromoRemainingMs(now: Date): number {
  if (!FREE_SHIPPING_PROMO_ENABLED) return 0;
  return Math.max(0, PROMO_END_EXCLUSIVE_MS - now.getTime());
}

export type FreeShippingPromoCartInput = {
  promoActive: boolean;
  lines: Array<{
    product: JarLine['product'] & { sales_channel?: string | null };
    quantity: number;
  }>;
  /** Özel kutuların kavanozları da toplam 3 kavanoza sayılır. */
  boxes?: Array<{ capacity: number }>;
};

export type FreeShippingPromoCartState = {
  active: boolean;
  /** Kampanya bu sepette kargoyu sıfırlıyor mu? */
  applies: boolean;
  /** Kampanyadan yararlanmak için eksik kavanoz */
  missingJars: number;
};

const PROMO_MIN_JARS = 3;

/** Geçerli sepet: en az bir kampanya paketi veya toplam en az 3 kavanoz. */
export function resolveFreeShippingPromoCart(
  input: FreeShippingPromoCartInput
): FreeShippingPromoCartState {
  if (!input.promoActive) return { active: false, applies: false, missingJars: 0 };

  const jars =
    input.lines.reduce((sum, line) => sum + jarsInLine(line.product, line.quantity), 0) +
    (input.boxes ?? []).reduce((sum, box) => sum + Math.max(0, box.capacity), 0);
  const missingJars = Math.max(0, PROMO_MIN_JARS - jars);
  return { active: true, applies: missingJars === 0, missingJars };
}

export function freeShippingPromoMissingJarsMessage(missingJars: number): string {
  return `${missingJars} kavanoz daha ekleyin, kargo bedava olsun`;
}

export function hasFreeShippingPromoTag(notes: string | null | undefined): boolean {
  return (notes ?? '').includes(FREE_SHIPPING_PROMO_TAG);
}

export function freeShippingAnnouncement(promoActive: boolean): string {
  return promoActive ? FREE_SHIPPING_PROMO_ANNOUNCEMENT : formatFreeShippingAnnouncement();
}
