import { roundCurrency } from '@/lib/coupons';
import { isOnlinePaymentDiscountLocalPreview } from '@/lib/payment/online-discount-preview';

export type OnlinePaymentDiscountSettings = {
  isEnabled: boolean;
  discountPercent: number;
  /** NULL = sınırsız; 0 = cap sıfır (indirim yok) */
  maxDiscountAmount: number | null;
  minCartAmount: number;
  liveActivated: boolean;
};

/** DB satırı yokken veya cap kolonu eksikken — mevcut üretim davranışı (100 TL cap) */
export const DEFAULT_ONLINE_PAYMENT_DISCOUNT: OnlinePaymentDiscountSettings = {
  isEnabled: false,
  discountPercent: 3,
  maxDiscountAmount: 100,
  minCartAmount: 0,
  liveActivated: false,
};

export type OnlinePaymentDiscountParams = {
  percent: number;
  maxAmount: number | null;
  minCartAmount: number;
};

export function isOnlinePaymentDiscountActive(
  settings: OnlinePaymentDiscountSettings
): boolean {
  return settings.isEnabled && settings.liveActivated;
}

export function isUnlimitedOnlinePaymentDiscountMax(
  maxDiscountAmount: number | null | undefined
): boolean {
  return maxDiscountAmount === null;
}

/**
 * onlineDiscount = productSubtotal × percent (NULL cap = sınırsız; 0 cap = indirim yok)
 * Kargo ve minimum sepet kontrolü çağıran tarafında shippingEligibleProductSubtotal ile yapılır.
 */
export function calculateOnlinePaymentDiscountAmount(
  shippingEligibleProductSubtotal: number,
  discountPercent: number,
  maxDiscountAmount: number | null = DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount,
  minCartAmount: number = DEFAULT_ONLINE_PAYMENT_DISCOUNT.minCartAmount
): number {
  const subtotal = roundCurrency(Math.max(0, shippingEligibleProductSubtotal));
  if (discountPercent <= 0 || subtotal <= 0) return 0;
  if (subtotal < roundCurrency(Math.max(0, minCartAmount))) return 0;
  const raw = roundCurrency((subtotal * discountPercent) / 100);
  if (isUnlimitedOnlinePaymentDiscountMax(maxDiscountAmount)) {
    return raw;
  }
  const cappedMax = maxDiscountAmount as number;
  const cap = roundCurrency(Math.max(0, cappedMax));
  return roundCurrency(Math.min(raw, cap));
}

export function resolveOnlinePaymentDiscountParams(
  paymentMethod: string | undefined | null,
  settings: OnlinePaymentDiscountSettings
): OnlinePaymentDiscountParams | null {
  const percent = resolveOnlinePaymentDiscountPercent(paymentMethod, settings);
  if (percent <= 0) return null;
  return {
    percent,
    maxAmount: settings.maxDiscountAmount,
    minCartAmount: settings.minCartAmount,
  };
}

export function resolveOnlinePaymentDiscountPercent(
  paymentMethod: string | undefined | null,
  settings: OnlinePaymentDiscountSettings
): number {
  if (paymentMethod !== 'iyzico') return 0;
  if (isOnlinePaymentDiscountLocalPreview()) return 0;
  if (!isOnlinePaymentDiscountActive(settings)) return 0;
  const pct = Number(settings.discountPercent);
  return Number.isFinite(pct) && pct > 0 ? pct : 0;
}

/** Mevcut sipariş — oluşturulurken kaydedilen oran; admin değişikliklerinden etkilenmez */
export function resolveOnlinePaymentDiscountPercentForOrder(
  order: {
    payment_method?: string | null;
    online_payment_discount_percent?: number | null;
  },
  settings: OnlinePaymentDiscountSettings
): number {
  const method = order.payment_method;
  if (method !== 'iyzico') return 0;

  const snap = order.online_payment_discount_percent;
  if (snap != null && Number.isFinite(Number(snap))) {
    const n = Number(snap);
    return n > 0 ? n : 0;
  }

  return resolveOnlinePaymentDiscountPercent('iyzico', settings);
}