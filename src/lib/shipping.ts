/**
 * Perakende kargo ücreti — tüm UI ve sunucu hesapları bu modülü kullanır.
 */
export const BASE_SHIPPING_FEE = 200.0;
/** Müşteri kargo ücreti için tek eşik. Sepet, checkout ve sipariş API bu sabiti kullanır. */
export const FREE_SHIPPING_THRESHOLD = 3000.0;

/** 3000 → "3.000" (ortam diline bağlı kalmadan) */
export function formatFreeShippingThresholdLabel(
  amount: number = FREE_SHIPPING_THRESHOLD
): string {
  const rounded = Math.round(amount);
  const digits = String(Math.abs(rounded));
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-${grouped}` : grouped;
}

export function formatFreeShippingAnnouncement(): string {
  return `${formatFreeShippingThresholdLabel()} TL ve Üzeri Kargo Bedava!`;
}

/** Kapıda ödeme hizmet bedeli (TL). Ürün + kargo dışında ek ücret yok. */
export const COD_FEE = 0;

/**
 * Kargo ücreti (indirimler düşülmeden önceki ürün toplamına göre).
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

/** Sepet ve ödeme ekranlarındaki ortak kargo mesajı */
export function freeShippingStatusMessage(productSubtotal: number): string {
  const remaining = remainingForFreeShipping(productSubtotal);
  if (remaining <= 0) return 'Kargonuz ücretsiz!';
  const label = remaining.toLocaleString('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return `Ücretsiz kargoya ${label} TL kaldı!`;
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