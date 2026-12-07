import type { SupabaseClient } from '@supabase/supabase-js';
import type { ResolvedCustomBoxLine } from './validate';
import { isCustomBoxLocalPreview } from './preview';

function allowOptimisticStockFallback(): boolean {
  if (isCustomBoxLocalPreview()) return true;
  return process.env.NODE_ENV !== 'production';
}

export async function deductCustomBoxLineStock(
  supabase: SupabaseClient,
  boxProductId: string,
  quantity: number
): Promise<boolean> {
  const { data, error } = await supabase.rpc('custom_box_deduct_stock', {
    p_box_product_id: boxProductId,
    p_quantity: quantity,
  });

  if (!error && typeof data === 'boolean') {
    return data;
  }

  if (!allowOptimisticStockFallback()) {
    throw new Error(
      'custom_box_deduct_stock RPC kullanılamıyor; production ortamında optimistic stok düşümü kapalı.'
    );
  }

  return deductCustomBoxLineStockFallback(supabase, boxProductId, quantity);
}

async function deductCustomBoxLineStockFallback(
  supabase: SupabaseClient,
  boxProductId: string,
  quantity: number
): Promise<boolean> {
  const { data: row, error } = await supabase
    .from('custom_box_products')
    .select('uses_source_stock, dedicated_stock, source_product_id')
    .eq('id', boxProductId)
    .maybeSingle();

  if (error || !row) return false;

  if (row.uses_source_stock === true) {
    if (!row.source_product_id) return false;
    const { data: product } = await supabase
      .from('products')
      .select('stock')
      .eq('id', row.source_product_id)
      .maybeSingle();
    const stock = Number(product?.stock ?? 0);
    if (stock < quantity) return false;
    const { error: updErr } = await supabase
      .from('products')
      .update({ stock: stock - quantity })
      .eq('id', row.source_product_id)
      .eq('stock', stock);
    return !updErr;
  }

  const dedicated = Number(row.dedicated_stock ?? 0);
  if (dedicated < quantity) return false;
  const { error: dedErr } = await supabase
    .from('custom_box_products')
    .update({ dedicated_stock: dedicated - quantity })
    .eq('id', boxProductId)
    .eq('dedicated_stock', dedicated);
  return !dedErr;
}

export async function restoreCustomBoxLineStock(
  supabase: SupabaseClient,
  boxProductId: string,
  quantity: number
): Promise<boolean> {
  const { data, error } = await supabase.rpc('custom_box_restore_stock', {
    p_box_product_id: boxProductId,
    p_quantity: quantity,
  });

  if (!error && typeof data === 'boolean') return data;

  if (!allowOptimisticStockFallback()) {
    throw new Error(
      'custom_box_restore_stock RPC kullanılamıyor; production ortamında optimistic stok iadesi kapalı.'
    );
  }

  const { data: row } = await supabase
    .from('custom_box_products')
    .select('uses_source_stock, dedicated_stock, source_product_id')
    .eq('id', boxProductId)
    .maybeSingle();
  if (!row) return false;

  if (row.uses_source_stock && row.source_product_id) {
    const { data: product } = await supabase
      .from('products')
      .select('stock')
      .eq('id', row.source_product_id)
      .maybeSingle();
    const stock = Number(product?.stock ?? 0);
    await supabase
      .from('products')
      .update({ stock: stock + quantity })
      .eq('id', row.source_product_id);
    return true;
  }

  const dedicated = Number(row.dedicated_stock ?? 0);
  await supabase
    .from('custom_box_products')
    .update({ dedicated_stock: dedicated + quantity })
    .eq('id', boxProductId);
  return true;
}

export async function commitCustomBoxStockForLines(
  supabase: SupabaseClient,
  lines: Array<Pick<ResolvedCustomBoxLine, 'boxProductId' | 'quantity'>>
): Promise<void> {
  for (const line of lines) {
    const ok = await deductCustomBoxLineStock(supabase, line.boxProductId, line.quantity);
    if (!ok) {
      throw new Error(`"${line.boxProductId}" için stok yetersiz (eşzamanlı sipariş olabilir).`);
    }
  }
}