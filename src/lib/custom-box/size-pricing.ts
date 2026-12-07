import { roundCurrency } from '@/lib/coupons';
import type { CustomBoxCatalogProduct } from '@/types/custom-box';

export type BoxCapacity = 3 | 6 | 12;

export type TieredBoxPrices = {
  3: number | null;
  6: number | null;
  12: number | null;
};

export function normalizeTieredBoxPrices(input: {
  priceByCapacity?: TieredBoxPrices | null;
  unitJarPrice?: number | null;
  /**
   * Migration 20260409 sonrası: NULL tier için unit_jar_price yedeklenmez;
   * satın alma engellenir.
   */
  tierColumnsPresent?: boolean;
}): TieredBoxPrices {
  const fromTier = input.priceByCapacity;
  const tierColumnsPresent = input.tierColumnsPresent === true;
  const legacy =
    !tierColumnsPresent &&
    input.unitJarPrice != null &&
    Number.isFinite(input.unitJarPrice)
      ? Number(input.unitJarPrice)
      : null;

  const pick = (tier: BoxCapacity): number | null => {
    const v = fromTier?.[tier];
    if (v != null && Number.isFinite(v) && v >= 0) return Number(v);
    return legacy;
  };

  return { 3: pick(3), 6: pick(6), 12: pick(12) };
}

export function getBoxUnitPriceForCapacity(
  prices: TieredBoxPrices,
  capacity: number
): number | null {
  if (capacity === 3) return prices[3];
  if (capacity === 6) return prices[6];
  if (capacity === 12) return prices[12];
  return null;
}

export function getCatalogUnitPriceForCapacity(
  product: Pick<
    CustomBoxCatalogProduct,
    'priceByCapacity' | 'unitJarPrice' | 'tierColumnsPresent'
  >,
  capacity: number
): number | null {
  return getBoxUnitPriceForCapacity(
    normalizeTieredBoxPrices({
      priceByCapacity: product.priceByCapacity,
      unitJarPrice: product.unitJarPrice,
      tierColumnsPresent: product.tierColumnsPresent,
    }),
    capacity
  );
}

export function isPurchasableForBoxCapacity(
  product: Pick<
    CustomBoxCatalogProduct,
    'priceByCapacity' | 'unitJarPrice' | 'catalogSection'
  >,
  capacity: number
): boolean {
  if (product.catalogSection === 'fresh_artichoke') {
    return (
      product.unitJarPrice != null &&
      Number.isFinite(product.unitJarPrice) &&
      product.unitJarPrice >= 0
    );
  }
  const unit = getCatalogUnitPriceForCapacity(product, capacity);
  return unit != null && Number.isFinite(unit);
}

/** Tekli perakende fiyata göre gerçek indirim yüzdesi (0–100). */
export function calculateRealDiscountPercent(
  retailUnitPrice: number | null | undefined,
  boxUnitPrice: number | null | undefined
): number {
  if (
    retailUnitPrice == null ||
    boxUnitPrice == null ||
    !Number.isFinite(retailUnitPrice) ||
    !Number.isFinite(boxUnitPrice) ||
    retailUnitPrice <= 0
  ) {
    return 0;
  }
  if (boxUnitPrice >= retailUnitPrice) return 0;
  const pct = ((retailUnitPrice - boxUnitPrice) / retailUnitPrice) * 100;
  return Math.round(pct * 10) / 10;
}

export type TieredBoxPricingLine = {
  boxUnitPrice: number;
  retailUnitPrice: number | null;
  quantity: number;
};

export type TieredBoxPricingResult = {
  /** Tekli satış fiyatlarıyla karşılaştırma toplamı */
  compareAtSubtotal: number;
  /** Kutuya özel birim fiyatlar toplamı — ek kutu yüzdesi UYGULANMAZ */
  finalPrice: number;
  savingsAmount: number;
  effectiveDiscountPercent: number;
  /** Geriye dönük uyumluluk alanları */
  subtotalBeforeDiscount: number;
  discountAmount: number;
  discountPercent: number;
};

/** Genel kutu indirim oranı (custom_box_sizes) bu hesapta kullanılmaz. */
export function calculateTieredBoxPricing(
  lines: TieredBoxPricingLine[]
): TieredBoxPricingResult {
  let compareAtSubtotal = 0;
  let finalPrice = 0;

  for (const line of lines) {
    if (line.quantity <= 0) continue;
    finalPrice += line.boxUnitPrice * line.quantity;
    if (line.retailUnitPrice != null && line.retailUnitPrice > 0) {
      compareAtSubtotal += line.retailUnitPrice * line.quantity;
    } else {
      compareAtSubtotal += line.boxUnitPrice * line.quantity;
    }
  }

  compareAtSubtotal = roundCurrency(compareAtSubtotal);
  finalPrice = roundCurrency(finalPrice);
  const savingsAmount = roundCurrency(Math.max(0, compareAtSubtotal - finalPrice));
  const effectiveDiscountPercent =
    compareAtSubtotal > 0
      ? Math.round((savingsAmount / compareAtSubtotal) * 1000) / 10
      : 0;

  return {
    compareAtSubtotal,
    finalPrice,
    savingsAmount,
    effectiveDiscountPercent,
    subtotalBeforeDiscount: compareAtSubtotal,
    discountAmount: savingsAmount,
    discountPercent: effectiveDiscountPercent,
  };
}

export function hasPendingTierPriceForSelection(
  lines: Record<string, number>,
  unitPriceByProductId: Record<string, number | null | undefined>
): boolean {
  return Object.entries(lines).some(([id, qty]) => {
    if (qty <= 0) return false;
    const p = unitPriceByProductId[id];
    return p == null || !Number.isFinite(p);
  });
}