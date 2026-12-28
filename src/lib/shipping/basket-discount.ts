import { roundCurrency } from '@/lib/coupons';

/** Ekstra sepet indirimi: ürün toplamı bu tutarın ÜZERİNDEYSE uygulanır (tam 6.000 TL dahil değil). */
export const BASKET_DISCOUNT_THRESHOLD = 6000;
export const BASKET_DISCOUNT_PERCENT = 2;

/** orders.notes etiketi; tutar sipariş anında dondurulur, kural değişse de eski sipariş değişmez. */
const BASKET_DISCOUNT_TAG = 'sepet-indirimi-tl=';

const THRESHOLD_LABEL = '6.000 TL';

export const BASKET_DISCOUNT_ANNOUNCEMENT = `${THRESHOLD_LABEL} Üzeri Siparişlerde Ekstra %${BASKET_DISCOUNT_PERCENT} İndirim!`;

export function combinedOnlineDiscountAnnouncement(onlinePercent: number): string {
  const total = (onlinePercent + BASKET_DISCOUNT_PERCENT).toLocaleString('tr-TR', {
    maximumFractionDigits: 1,
  });
  return `${THRESHOLD_LABEL} Üzeri Online Ödemelerde Toplam %${total} İndirim!`;
}

export function calculateBasketDiscount(productSubtotal: number): number {
  const subtotal = roundCurrency(Math.max(0, productSubtotal));
  if (subtotal <= BASKET_DISCOUNT_THRESHOLD) return 0;
  return roundCurrency((subtotal * BASKET_DISCOUNT_PERCENT) / 100);
}

export function basketDiscountTag(amount: number): string | null {
  return amount > 0 ? `${BASKET_DISCOUNT_TAG}${amount.toFixed(2)}` : null;
}

/** Etiketi olmayan (kuraldan önceki) siparişlerde 0 döner. */
export function basketDiscountFromNotes(notes: string | null | undefined): number {
  const match = (notes ?? '').match(/(?:^|;)sepet-indirimi-tl=(\d+\.\d{2})(?:;|$)/);
  return match ? Number(match[1]) : 0;
}
