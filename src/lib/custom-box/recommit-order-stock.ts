import type { SupabaseClient } from '@supabase/supabase-js';
import { commitCustomBoxStockForLines } from './stock';

/** Zaman aşımı sonrası geç gelen başarılı ödemede stoku yeniden düşer (bir kez). */
export async function recommitCustomBoxStockAfterLatePayment(
  sb: SupabaseClient,
  orderId: string
): Promise<void> {
  const { data: boxes } = await sb
    .from('order_custom_boxes')
    .select('id, stock_committed, stock_restored')
    .eq('order_id', orderId);

  if (!boxes?.length) return;

  for (const box of boxes) {
    if (box.stock_committed !== true || box.stock_restored !== true) continue;

    const { data: lines } = await sb
      .from('order_custom_box_lines')
      .select('custom_box_product_id, quantity')
      .eq('order_custom_box_id', box.id);

    const payload = (lines ?? [])
      .filter((l) => l.custom_box_product_id)
      .map((l) => ({
        boxProductId: String(l.custom_box_product_id),
        quantity: Number(l.quantity),
      }));

    if (payload.length === 0) continue;

    await commitCustomBoxStockForLines(sb, payload);

    await sb
      .from('order_custom_boxes')
      .update({ stock_restored: false })
      .eq('id', box.id);
  }
}