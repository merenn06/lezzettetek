import type { SupabaseClient } from '@supabase/supabase-js';

let cached: { at: number; value: boolean } | null = null;
const CACHE_MS = 60_000;

/** migration 20261208 — orders.user_id kolonu (migration öncesi hotfix deploy için). */
export async function isOrderUserIdColumnReady(
  sb: SupabaseClient | null
): Promise<boolean> {
  if (!sb) return false;

  const now = Date.now();
  if (cached && now - cached.at < CACHE_MS) {
    return cached.value;
  }

  const { error } = await sb.from('orders').select('user_id').limit(1);
  if (!error) {
    cached = { at: now, value: true };
    return true;
  }

  if (error.code === '42703') {
    cached = { at: now, value: false };
    return false;
  }

  console.error('[order-user-id-column] unexpected error probing user_id:', error);
  throw new Error(`orders.user_id probe failed: ${error.code ?? 'unknown'} ${error.message}`);
}

export function clearOrderUserIdColumnCache(): void {
  cached = null;
}