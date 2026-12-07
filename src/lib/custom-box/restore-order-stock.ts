import { supabase } from '@/lib/supabaseClient';
import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from './defaults';
import { restoreCustomBoxLineStock } from './stock';
import { restoreProductStockForOrderItems } from '@/lib/orders/product-stock';

/** İptal edilen siparişte kutu stoklarını bir kez iade eder. */
export async function restoreCustomBoxStockForCancelledOrder(orderId: string): Promise<void> {
  if (!supabase) return;

  const { data: order } = await supabase
    .from('orders')
    .select('status, payment_status')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) return;

  if (order.status === 'paid' || order.payment_status === 'paid') {
    return;
  }

  if (order.status !== 'iptal' && order.status !== 'payment_failed') {
    return;
  }

  const { data: boxes, error } = await supabase
    .from('order_custom_boxes')
    .select('id, stock_committed, stock_restored')
    .eq('order_id', orderId);

  if (error || !boxes?.length) return;

  for (const box of boxes) {
    if (box.stock_committed !== true || box.stock_restored === true) continue;

    const { data: lines } = await supabase
      .from('order_custom_box_lines')
      .select('custom_box_product_id, quantity')
      .eq('order_custom_box_id', box.id);

    for (const line of lines ?? []) {
      if (!line.custom_box_product_id) continue;
      await restoreCustomBoxLineStock(
        supabase,
        String(line.custom_box_product_id),
        Number(line.quantity)
      );
    }

    await supabase
      .from('order_custom_boxes')
      .update({ stock_restored: true })
      .eq('id', box.id);
  }

  const { data: orderFlags } = await supabase
    .from('orders')
    .select('product_stock_restored')
    .eq('id', orderId)
    .maybeSingle();

  if (orderFlags?.product_stock_restored === true) {
    return;
  }

  const { data: orderItems } = await supabase
    .from('order_items')
    .select('product_id, quantity, line_type')
    .eq('order_id', orderId);

  const retailLines =
    orderItems?.filter(
      (row) =>
        row.line_type !== 'custom_box' &&
        String(row.product_id) !== CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID
    ) ?? [];

  if (retailLines.length > 0) {
    await restoreProductStockForOrderItems(
      supabase,
      retailLines.map((r) => ({
        product_id: String(r.product_id),
        quantity: Number(r.quantity),
      }))
    );
  }

  try {
    await supabase
      .from('orders')
      .update({ product_stock_restored: true })
      .eq('id', orderId);
  } catch {
    // Kolon yoksa (migration uygulanmamış) sessizce geç
  }
}