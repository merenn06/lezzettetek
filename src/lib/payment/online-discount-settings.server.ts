import '@/lib/server/assert-server-only';
import { getSupabaseServiceRoleClient } from '@/lib/supabase/service-role-client';
import {
  DEFAULT_ONLINE_PAYMENT_DISCOUNT,
  type OnlinePaymentDiscountSettings,
} from '@/lib/payment/online-discount-math';

let cache: { at: number; value: OnlinePaymentDiscountSettings } | null = null;
/** Kısa TTL — checkout ile sipariş oluşturma arasında ayar sapmasını sınırlar */
const CACHE_MS = 3_000;

export async function fetchOnlinePaymentDiscountSettings(): Promise<OnlinePaymentDiscountSettings> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_MS) return cache.value;

  const sb = getSupabaseServiceRoleClient();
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
    maxDiscountAmount: parseMaxDiscountAmountFromDb(data.max_discount_amount),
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

/** NULL = sınırsız; undefined = kolon gelmedi → varsayılan cap */
export function parseMaxDiscountAmountFromDb(raw: unknown): number | null {
  if (raw === null) return null;
  if (raw === undefined) return DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount;
  const n = Number(raw);
  return Number.isFinite(n) ? n : DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount;
}