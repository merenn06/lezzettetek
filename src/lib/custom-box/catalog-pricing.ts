import { hasPendingTierPriceForSelection } from './size-pricing';

export function customBoxSelectionHasPendingPrices(
  lines: Record<string, number>,
  unitPrices: Record<string, number | null | undefined>
): boolean {
  return hasPendingTierPriceForSelection(lines, unitPrices);
}

export function unitJarPriceForCalculation(
  unitPrices: Record<string, number | null | undefined>,
  productId: string
): number {
  const price = unitPrices[productId];
  return price != null && Number.isFinite(price) ? price : 0;
}