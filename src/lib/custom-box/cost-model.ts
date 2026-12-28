import { roundCurrency } from '@/lib/coupons';
import { BASE_SHIPPING_FEE, FREE_SHIPPING_THRESHOLD } from '@/lib/shipping';

export type CustomBoxCostSettings = {
  adExpensePercent: number;
  otherExpensePercent: number;
  packagingSingle: number;
  packaging3: number;
  packaging6: number;
  packaging12: number;
  shippingPrepaidSingle: number;
  shippingPrepaid3: number;
  shippingPrepaid6: number;
  shippingPrepaid12: number;
  shippingCodSingle: number;
  shippingCod3: number;
  shippingCod6: number;
  shippingCod12: number;
  customerShippingFee: number;
  freeShippingThreshold: number;
};

export const DEFAULT_CUSTOM_BOX_COST_SETTINGS: CustomBoxCostSettings = {
  adExpensePercent: 15,
  otherExpensePercent: 10,
  packagingSingle: 25,
  packaging3: 40,
  packaging6: 60,
  packaging12: 100,
  shippingPrepaidSingle: 135,
  shippingPrepaid3: 140,
  shippingPrepaid6: 170,
  shippingPrepaid12: 220,
  shippingCodSingle: 180,
  shippingCod3: 210,
  shippingCod6: 240,
  shippingCod12: 300,
  customerShippingFee: BASE_SHIPPING_FEE,
  freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
};

export type BoxCostTier = 'single' | 'jar_3' | 'jar_6' | 'jar_12';

export function capacityToCostTier(capacity: number): BoxCostTier {
  if (capacity >= 12) return 'jar_12';
  if (capacity >= 6) return 'jar_6';
  if (capacity >= 3) return 'jar_3';
  return 'single';
}

function pickByTier(tier: BoxCostTier, map: Record<BoxCostTier, number>): number {
  return map[tier];
}

export function customerShippingCharge(
  productSubtotal: number,
  settings: CustomBoxCostSettings
): number {
  const threshold = settings.freeShippingThreshold;
  if (productSubtotal >= threshold) return 0;
  return settings.customerShippingFee;
}

export type RemainingAmountInput = {
  productTotal: number;
  capacity: number;
  paymentKind: 'online' | 'cod';
  settings?: Partial<CustomBoxCostSettings>;
  targetNetTotal: number;
};

export type RemainingAmountResult = {
  customerShipping: number;
  packagingCost: number;
  actualShippingCost: number;
  remainingAmount: number;
  targetNetTotal: number;
  belowTarget: boolean;
};

/**
 * Kalan tutar = (ürün toplamı + müşteriden alınan kargo) × (1 − reklam% − diğer%)
 *              − gerçek kargo maliyeti − paketleme maliyeti
 */
export function calculateRemainingAmount(input: RemainingAmountInput): RemainingAmountResult {
  const settings = { ...DEFAULT_CUSTOM_BOX_COST_SETTINGS, ...input.settings };
  const tier = capacityToCostTier(input.capacity);

  const packagingCost = pickByTier(tier, {
    single: settings.packagingSingle,
    jar_3: settings.packaging3,
    jar_6: settings.packaging6,
    jar_12: settings.packaging12,
  });

  const actualShippingCost =
    input.paymentKind === 'cod'
      ? pickByTier(tier, {
          single: settings.shippingCodSingle,
          jar_3: settings.shippingCod3,
          jar_6: settings.shippingCod6,
          jar_12: settings.shippingCod12,
        })
      : pickByTier(tier, {
          single: settings.shippingPrepaidSingle,
          jar_3: settings.shippingPrepaid3,
          jar_6: settings.shippingPrepaid6,
          jar_12: settings.shippingPrepaid12,
        });

  const customerShipping = customerShippingCharge(input.productTotal, settings);
  const netMultiplier =
    1 -
    (settings.adExpensePercent + settings.otherExpensePercent) / 100;

  const remainingAmount = roundCurrency(
    (input.productTotal + customerShipping) * netMultiplier -
      actualShippingCost -
      packagingCost
  );

  const targetNetTotal = roundCurrency(input.targetNetTotal);

  return {
    customerShipping,
    packagingCost,
    actualShippingCost,
    remainingAmount,
    targetNetTotal,
    belowTarget: remainingAmount < targetNetTotal - 0.009,
  };
}

export function mapCostSettingsRow(row: Record<string, unknown>): CustomBoxCostSettings {
  return {
    adExpensePercent: Number(row.ad_expense_percent ?? 15),
    otherExpensePercent: Number(row.other_expense_percent ?? 10),
    packagingSingle: Number(row.packaging_single ?? 25),
    packaging3: Number(row.packaging_3 ?? 40),
    packaging6: Number(row.packaging_6 ?? 60),
    packaging12: Number(row.packaging_12 ?? 100),
    shippingPrepaidSingle: Number(row.shipping_prepaid_single ?? 135),
    shippingPrepaid3: Number(row.shipping_prepaid_3 ?? 140),
    shippingPrepaid6: Number(row.shipping_prepaid_6 ?? 170),
    shippingPrepaid12: Number(row.shipping_prepaid_12 ?? 220),
    shippingCodSingle: Number(row.shipping_cod_single ?? 180),
    shippingCod3: Number(row.shipping_cod_3 ?? 210),
    shippingCod6: Number(row.shipping_cod_6 ?? 240),
    shippingCod12: Number(row.shipping_cod_12 ?? 300),
    customerShippingFee: Number(row.customer_shipping_fee ?? BASE_SHIPPING_FEE),
    freeShippingThreshold: Number(row.free_shipping_threshold ?? FREE_SHIPPING_THRESHOLD),
  };
}

export function costSettingsToDbPatch(
  settings: CustomBoxCostSettings
): Record<string, number | string> {
  return {
    ad_expense_percent: settings.adExpensePercent,
    other_expense_percent: settings.otherExpensePercent,
    packaging_single: settings.packagingSingle,
    packaging_3: settings.packaging3,
    packaging_6: settings.packaging6,
    packaging_12: settings.packaging12,
    shipping_prepaid_single: settings.shippingPrepaidSingle,
    shipping_prepaid_3: settings.shippingPrepaid3,
    shipping_prepaid_6: settings.shippingPrepaid6,
    shipping_prepaid_12: settings.shippingPrepaid12,
    shipping_cod_single: settings.shippingCodSingle,
    shipping_cod_3: settings.shippingCod3,
    shipping_cod_6: settings.shippingCod6,
    shipping_cod_12: settings.shippingCod12,
    customer_shipping_fee: settings.customerShippingFee,
    free_shipping_threshold: settings.freeShippingThreshold,
    updated_at: new Date().toISOString(),
  };
}