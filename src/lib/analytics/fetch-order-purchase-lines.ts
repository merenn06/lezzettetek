import { supabase } from '@/lib/supabaseClient';
import {
  buildGa4PurchaseLinesFromSnapshot,
  buildMetaPurchaseItemsFromSnapshot,
  type OrderBoxLineSnapshot,
  type RetailOrderLineSnapshot,
  resolveGa4PurchaseFinancials,
  type Ga4PurchaseFinancialSnapshot,
} from '@/lib/analytics/order-purchase-lines';
import type { MetaPurchaseItemInput } from '@/lib/meta/purchase';
import type { Ga4PurchaseLineItem } from '@/lib/analytics/ga4-purchase';

export type OrderPurchaseAnalyticsSnapshot = {
  metaItems: MetaPurchaseItemInput[];
  ga4Items: Ga4PurchaseLineItem[];
  financials: Ga4PurchaseFinancialSnapshot;
};

export async function fetchOrderPurchaseAnalyticsLines(
  orderId: string
): Promise<OrderPurchaseAnalyticsSnapshot | null> {
  if (!supabase || !orderId.trim()) return null;

  const { data: order } = await supabase
    .from('orders')
    .select(
      'shipping_fee, discount_amount, online_payment_discount_amount'
    )
    .eq('id', orderId)
    .maybeSingle();

  const { data: itemRows } = await supabase
    .from('order_items')
    .select('product_id, quantity, unit_price, line_type')
    .eq('order_id', orderId);

  const retailRows = (itemRows ?? []) as RetailOrderLineSnapshot[];
  const productIds = [
    ...new Set(
      retailRows
        .filter((r) => r.line_type !== 'custom_box')
        .map((r) => String(r.product_id))
    ),
  ];

  const productNames = new Map<string, string>();
  const productChannels = new Map<string, string>();
  if (productIds.length > 0) {
    const { data: products } = await supabase
      .from('products')
      .select('id, name, sales_channel')
      .in('id', productIds);
    for (const p of products ?? []) {
      productNames.set(String(p.id), String(p.name));
      productChannels.set(String(p.id), String(p.sales_channel));
    }
  }

  const retailLines: RetailOrderLineSnapshot[] = retailRows.map((row) => ({
    ...row,
    product_name: productNames.get(String(row.product_id)) ?? null,
    sales_channel: productChannels.get(String(row.product_id)) ?? null,
  }));

  const { data: boxes } = await supabase
    .from('order_custom_boxes')
    .select('id')
    .eq('order_id', orderId);

  const boxLines: OrderBoxLineSnapshot[] = [];
  for (const box of boxes ?? []) {
    const { data: lines } = await supabase
      .from('order_custom_box_lines')
      .select(
        'custom_box_product_id, source_product_id, display_name, quantity, unit_jar_price'
      )
      .eq('order_custom_box_id', box.id);
    for (const line of lines ?? []) {
      boxLines.push({
        custom_box_product_id: String(line.custom_box_product_id),
        source_product_id: line.source_product_id
          ? String(line.source_product_id)
          : null,
        display_name: String(line.display_name),
        quantity: Number(line.quantity),
        unit_jar_price: Number(line.unit_jar_price),
      });
    }
  }

  const snapshot = {
    retailLines,
    boxLines,
  };

  return {
    metaItems: buildMetaPurchaseItemsFromSnapshot(snapshot),
    ga4Items: buildGa4PurchaseLinesFromSnapshot(snapshot),
    financials: resolveGa4PurchaseFinancials(order ?? {}),
  };
}