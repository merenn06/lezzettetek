import { roundCurrency } from '@/lib/coupons';

/** Kuruş bazında hedef toplama oransal dağıtım (largest remainder). */
export function spreadKurusToTarget(
  lineGrossCents: number[],
  targetTotalCents: number
): number[] {
  if (lineGrossCents.length === 0) return [];
  const sumGross = lineGrossCents.reduce((a, b) => a + b, 0);
  if (sumGross <= 0 || targetTotalCents <= 0) {
    return lineGrossCents.map(() => 0);
  }

  const raw = lineGrossCents.map((c) => (c * targetTotalCents) / sumGross);
  const floors = raw.map((r) => Math.floor(r));
  let remainder = targetTotalCents - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);

  const out = [...floors];
  let idx = 0;
  while (remainder > 0 && order.length > 0) {
    out[order[idx % order.length].i] += 1;
    remainder -= 1;
    idx += 1;
  }
  return out;
}

export function centsToDecimal(cents: number): number {
  return roundCurrency(cents / 100);
}

export type IyzicoProductLineAllocationInput = {
  /** Satır brüt tutarları (TL) */
  lineGross: number[];
  productSubtotal: number;
  shippingEligibleSubtotal: number;
  productAfterOnline: number;
};

/**
 * Kupon, sepet ve online ödeme indirimini kargo hariç satırlara oransal dağıtır.
 * Toplam = productAfterOnline (kuruş hassasiyeti).
 */
export function allocateIyzicoProductLinePrices(
  input: IyzicoProductLineAllocationInput
): number[] {
  const grossCents = input.lineGross.map((g) =>
    Math.max(0, Math.round(roundCurrency(g) * 100))
  );
  const targetCouponCents = Math.max(
    0,
    Math.round(roundCurrency(input.shippingEligibleSubtotal) * 100)
  );
  const afterCouponCents = spreadKurusToTarget(grossCents, targetCouponCents);

  const targetFinalCents = Math.max(
    0,
    Math.round(roundCurrency(input.productAfterOnline) * 100)
  );
  const finalCents = spreadKurusToTarget(afterCouponCents, targetFinalCents);

  return finalCents.map(centsToDecimal);
}

export function assertIyzicoBasketPricesPositive(
  prices: number[],
  context = 'iyzico sepet'
): void {
  for (let i = 0; i < prices.length; i++) {
    const p = prices[i];
    if (!Number.isFinite(p) || p <= 0) {
      throw new Error(`${context}: kalem ${i} fiyatı sıfır veya negatif (${p})`);
    }
  }
}

export function sumBasketPrices(prices: number[]): number {
  return roundCurrency(prices.reduce((s, p) => s + p, 0));
}