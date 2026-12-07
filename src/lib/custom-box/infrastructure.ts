import type { SupabaseClient } from '@supabase/supabase-js';
import { isCustomBoxLocalPreview } from './preview';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';

let cachedReady: { at: number; value: boolean } | null = null;
let cachedTiered: { at: number; value: boolean } | null = null;
const CACHE_MS = 60_000;

async function customBoxProductsTableExists(sb: SupabaseClient): Promise<boolean> {
  const { error } = await sb.from('custom_box_products').select('id', { head: true, count: 'exact' });
  if (!error) return true;
  const code = String((error as { code?: string }).code ?? '');
  const msg = error.message ?? '';
  return !(
    code === 'PGRST205' ||
    code === '42P01' ||
    msg.includes('Could not find the table') ||
    msg.includes('does not exist')
  );
}

/** price_3/6/12 kolonları (migration 20260409) uygulandı mı? */
export async function isCustomBoxTieredPricingReady(
  sb: SupabaseClient | null
): Promise<boolean> {
  if (isCustomBoxLocalPreview()) return true;
  if (!sb) return false;

  const now = Date.now();
  if (cachedTiered && now - cachedTiered.at < CACHE_MS) {
    return cachedTiered.value;
  }

  if (!(await customBoxProductsTableExists(sb))) {
    cachedTiered = { at: now, value: false };
    return false;
  }

  const { error } = await sb.from('custom_box_products').select('price_3').limit(1);
  const ready = !error || error.code !== '42703';
  cachedTiered = { at: now, value: ready };
  return ready;
}

/** Migration RPC ve tablolar hazır mı? (canlıda migration yoksa false) */
export async function isCustomBoxInfrastructureReady(
  sb: SupabaseClient | null
): Promise<boolean> {
  if (isCustomBoxLocalPreview()) return true;
  if (!sb) return false;

  const now = Date.now();
  if (cachedReady && now - cachedReady.at < CACHE_MS) {
    return cachedReady.value;
  }

  if (!(await customBoxProductsTableExists(sb))) {
    cachedReady = { at: now, value: false };
    return false;
  }

  const tiered = await isCustomBoxTieredPricingReady(sb);
  if (!tiered) {
    cachedReady = { at: now, value: false };
    return false;
  }

  let ready = false;

  const { error: rpcError } = await sb.rpc('custom_box_deduct_stock', {
    p_box_product_id: NIL_UUID,
    p_quantity: 0,
  });

  if (!rpcError) {
    ready = true;
  } else {
    const code = String((rpcError as { code?: string }).code ?? '');
    const msg = rpcError.message ?? '';
    const missingFn =
      code === '42883' ||
      code === 'PGRST202' ||
      msg.includes('does not exist') ||
      msg.includes('Could not find the function');
    ready = !missingFn;
  }

  cachedReady = { at: now, value: ready };
  return ready;
}

export function clearCustomBoxInfrastructureCache(): void {
  cachedReady = null;
  cachedTiered = null;
}