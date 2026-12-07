import { createClient } from '@supabase/supabase-js';
import { roundCurrency } from '@/lib/coupons';
import { isOnlinePaymentDiscountLocalPreview } from '@/lib/payment/online-discount-preview';

export type OnlinePaymentDiscountSettings = {
  isEnabled: boolean;
  discountPercent: number;
  maxDiscountAmount: number;
  minCartAmount: number;
  liveActivated: boolean;
};

export const DEFAULT_ONLINE_PAYMENT_DISCOUNT: OnlinePaymentDiscountSettings = {
  isEnabled: false,
  discountPercent: 3,
  maxDiscountAmount: 100,
  minCartAmount: 0,
  liveActivated: false,
};

export type OnlinePaymentDiscountParams = {
  percent: number;
  maxAmount: number;
  minCartAmount: number;
};

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function getClient() {
  if (!supabaseUrl || !supabaseKey) return null;
  return createClient(supabaseUrl, supabaseKey);
}

let cache: { at: number; value: OnlinePaymentDiscountSettings } | null = null;
const CACHE_MS = 30_000;

export function isOnlinePaymentDiscountActive(
  settings: OnlinePaymentDiscountSettings
): boolean {
  return settings.isEnabled && settings.liveActivated;
}

export async function fetchOnlinePaymentDiscountSettings(): Promise<OnlinePaymentDiscountSettings> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) return cache.value;

  const sb = getClient();
  if (!sb) {
    return DEFAULT_ONLINE_PAYMENT_DISCOUNT;
  }

  const { data, error } = await sb
    .from('online_payment_discount_settings')
    .select(
      'is_enabled, discount_percent, live_activated, max_discount_amount, min_cart_amount'
    )
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    const missingColumn =
      error?.code === '42703' ||
      String(error?.message ?? '').includes('max_discount_amount');
    if (missingColumn) {
      const { data: legacy, error: legacyErr } = await sb
        .from('online_payment_discount_settings')
        .select('is_enabled, discount_percent, live_activated')
        .eq('id', 1)
        .maybeSingle();
      if (!legacyErr && legacy) {
        const value: OnlinePaymentDiscountSettings = {
          isEnabled: legacy.is_enabled === true,
          discountPercent: Number(legacy.discount_percent ?? 3),
          maxDiscountAmount: DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount,
          minCartAmount: DEFAULT_ONLINE_PAYMENT_DISCOUNT.minCartAmount,
          liveActivated: legacy.live_activated === true,
        };
        cache = { at: now, value };
        return value;
      }
    }
    const value = DEFAULT_ONLINE_PAYMENT_DISCOUNT;
    cache = { at: now, value };
    return value;
  }

  const value: OnlinePaymentDiscountSettings = {
    isEnabled: data.is_enabled === true,
    discountPercent: Number(data.discount_percent ?? 3),
    maxDiscountAmount: Number(
      data.max_discount_amount ?? DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount
    ),
    minCartAmount: Number(
      data.min_cart_amount ?? DEFAULT_ONLINE_PAYMENT_DISCOUNT.minCartAmount
    ),
    liveActivated: data.live_activated === true,
  };
  cache = { at: now, value };
  return value;
}

export function clearOnlinePaymentDiscountSettingsCache(): void {
  cache = null;
}

/**
 * onlineDiscount = min(productSubtotal × percent, maxAmount)
 * Kargo ve minimum sepet kontrolü çağıran tarafında shippingEligibleProductSubtotal ile yapılır.
 */
export function calculateOnlinePaymentDiscountAmount(
  shippingEligibleProductSubtotal: number,
  discountPercent: number,
  maxDiscountAmount: number = DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount,
  minCartAmount: number = DEFAULT_ONLINE_PAYMENT_DISCOUNT.minCartAmount
): number {
  const subtotal = roundCurrency(Math.max(0, shippingEligibleProductSubtotal));
  if (discountPercent <= 0 || subtotal <= 0) return 0;
  if (subtotal < roundCurrency(Math.max(0, minCartAmount))) return 0;
  const raw = roundCurrency((subtotal * discountPercent) / 100);
  const cap = roundCurrency(Math.max(0, maxDiscountAmount));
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