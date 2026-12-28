import type { SupabaseClient } from '@supabase/supabase-js';
import { isCustomerOrderAccessDisabled } from '@/lib/auth/customer-auth';
import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '@/lib/custom-box/defaults';
import type { Order, OrderItem } from '@/types/orders';

export type CustomerOrderListRow = Pick<
  Order,
  'id' | 'created_at' | 'total_price' | 'status' | 'shipping_fee' | 'payment_method'
>;

/** Oturum + RLS ile müşterinin user_id bağlı siparişleri (e-posta filtresi yok). */
export async function fetchCustomerOrdersForSession(
  supabase: SupabaseClient,
  limit = 20
): Promise<CustomerOrderListRow[]> {
  if (isCustomerOrderAccessDisabled()) return [];

  const { data, error } = await supabase
    .from('orders')
    .select('id, created_at, total_price, status, shipping_fee, payment_method')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('[customer-orders] list error', error);
    return [];
  }

  return (data ?? []) as CustomerOrderListRow[];
}

export async function fetchCustomerOrderByIdForSession(
  supabase: SupabaseClient,
  orderId: string
): Promise<Order | null> {
  if (isCustomerOrderAccessDisabled() || !orderId.trim()) return null;

  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, created_at, user_id, status, payment_method, total_price, shipping_fee, discount_amount, online_payment_discount_amount, notes'
    )
    .eq('id', orderId)
    .maybeSingle();

  if (error || !data) return null;
  return data as Order;
}

export async function fetchOrderItemsForDisplay(
  supabase: SupabaseClient,
  orderId: string
): Promise<OrderItem[]> {
  if (!orderId.trim()) return [];

  const { data: itemsData, error } = await supabase
    .from('order_items')
    .select('id, order_id, product_id, quantity, unit_price, price, line_type')
    .eq('order_id', orderId);

  if (error || !itemsData?.length) return [];

  const retailRows = itemsData.filter(
    (item) =>
      item.line_type !== 'custom_box' &&
      String(item.product_id) !== CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID
  );

  const productIds = [...new Set(retailRows.map((item) => item.product_id))];
  let productNameMap = new Map<string, string>();

  if (productIds.length > 0) {
    const { data: productsData } = await supabase
      .from('products')
      .select('id, name')
      .in('id', productIds);

    (productsData ?? []).forEach((p) => productNameMap.set(p.id, p.name));
  }

  return retailRows.map((item) => {
    const unit = item.unit_price ?? 0;
    const lineTotal = item.price ?? unit * item.quantity;
    return {
      id: item.id,
      created_at: new Date().toISOString(),
      order_id: item.order_id,
      product_id: item.product_id,
      product_name: productNameMap.get(item.product_id) || 'Ürün',
      unit_price: unit,
      quantity: item.quantity,
      line_total: lineTotal,
    };
  });
}

export type OrderCustomBoxDisplayLine = {
  display_name: string;
  gramaj: string | null;
  quantity: number;
};

export type OrderCustomBoxDisplay = {
  id: string;
  label: string;
  final_price: number;
  lines: OrderCustomBoxDisplayLine[];
};

export async function fetchOrderCustomBoxesForDisplay(
  supabase: SupabaseClient,
  orderId: string
): Promise<OrderCustomBoxDisplay[]> {
  if (!orderId.trim()) return [];

  const { data, error } = await supabase
    .from('order_custom_boxes')
    .select('id, label, final_price')
    .eq('order_id', orderId);

  if (error || !data) return [];

  const result: OrderCustomBoxDisplay[] = [];
  for (const b of data) {
    const { data: lines } = await supabase
      .from('order_custom_box_lines')
      .select('display_name, gramaj, quantity')
      .eq('order_custom_box_id', b.id);

    result.push({
      id: b.id,
      label: String(b.label),
      final_price: Number(b.final_price),
      lines: (lines ?? []).map((l) => ({
        display_name: String(l.display_name),
        gramaj: l.gramaj ? String(l.gramaj) : null,
        quantity: Number(l.quantity),
      })),
    });
  }
  return result;
}