import type { SupabaseClient } from '@supabase/supabase-js';

let cached: { at: number; value: boolean } | null = null;
const CACHE_MS = 60_000;

/** migration 20260410 — orders.shipping_fee kolonu */
export async function isOrderShippingFeeColumnReady(
  sb: SupabaseClient | null
): Promise<boolean> {
  if (!sb) return false;

  const now = Date.now();
  if (cached && now - cached.at < CACHE_MS) {
    return cached.value;
  }

  const { error } = await sb.from('orders').select('shipping_fee').limit(1);
  const ready = !error || error.code !== '42703';
  cached = { at: now, value: ready };
  return ready;
}

export function clearOrderShippingFeeColumnCache(): void {
  cached = null;
}