import { calculateTieredBoxPricing, type TieredBoxPricingLine } from './size-pricing';

export { calculateTieredBoxPricing, type TieredBoxPricingLine, type TieredBoxPricingResult } from './size-pricing';

/** Genel kutu indirimi (_discountPercent) uygulanmaz — yalnızca tier birim fiyatları. */
export function calculateCustomBoxPricing(
  lines: Array<{ unitJarPrice: number; quantity: number; retailUnitPrice?: number | null }>,
  _discountPercent = 0
) {
  const tieredLines: TieredBoxPricingLine[] = lines.map((line) => ({
    boxUnitPrice: line.unitJarPrice,
    retailUnitPrice: line.retailUnitPrice ?? null,
    quantity: line.quantity,
  }));
  return calculateTieredBoxPricing(tieredLines);
}

export function countSelectedJars(lines: Record<string, number>): number {
  return Object.values(lines).reduce((sum, qty) => sum + (qty > 0 ? qty : 0), 0);
}