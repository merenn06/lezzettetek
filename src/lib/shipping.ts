/**
 * Perakende kargo ücreti — tüm UI ve sunucu hesapları bu modülü kullanır.
 */
export const BASE_SHIPPING_FEE = 100.0;
/** Müşteri kargo ücreti için tek eşik. Sepet, checkout ve sipariş API bu sabiti kullanır. */
export const FREE_SHIPPING_THRESHOLD = 2500.0;

/** 2500 → "2.500" (ortam diline bağlı kalmadan) */
export function formatFreeShippingThresholdLabel(
  amount: number = FREE_SHIPPING_THRESHOLD
): string {
  const rounded = Math.round(amount);
  const digits = String(Math.abs(rounded));
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-${grouped}` : grouped;
}

export function formatFreeShippingAnnouncement(): string {
  return `${formatFreeShippingThresholdLabel()} TL VE ÜZERİ KARGO BEDAVA!`;
}

/** Kapıda ödeme hizmet bedeli (TL). Ürün + kargo dışında ek ücret yok. */
export const COD_FEE = 0;

/**
 * Kargo ücreti (indirim sonrası ürün toplamına göre).
 */
export function calculateShipping(shippingEligibleProductSubtotal: number): number {
  if (shippingEligibleProductSubtotal <= 0) {
    return 0;
  }
  if (shippingEligibleProductSubtotal >= FREE_SHIPPING_THRESHOLD) {
    return 0;
  }
  return BASE_SHIPPING_FEE;
}

export function calculateCodFee(isCod: boolean): number {
  return isCod ? COD_FEE : 0;
}

export function remainingForFreeShipping(shippingEligibleProductSubtotal: number): number {
  if (shippingEligibleProductSubtotal >= FREE_SHIPPING_THRESHOLD) {
    return 0;
  }
  return roundCurrency(FREE_SHIPPING_THRESHOLD - shippingEligibleProductSubtotal);
}

export function freeShippingProgressPercent(shippingEligibleProductSubtotal: number): number {
  if (FREE_SHIPPING_THRESHOLD <= 0) return 100;
  const pct = (Math.max(0, shippingEligibleProductSubtotal) / FREE_SHIPPING_THRESHOLD) * 100;
  return Math.min(100, Math.max(0, pct));
}

export function isFreeShippingEligible(shippingEligibleProductSubtotal: number): boolean {
  return shippingEligibleProductSubtotal >= FREE_SHIPPING_THRESHOLD;
}

function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}