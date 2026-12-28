import { supabase } from '@/lib/supabaseClient';
import { verifyOrderViewAccessToken } from '@/lib/orders/order-access-token';

export type OrderViewAccessRow = {
  id: string;
  created_at: string;
  total_price: number | string | null;
  payment_method: string | null;
  payment_status: string | null;
  status: string | null;
  payment_error_message?: string | null;
  discount_amount?: number | string | null;
  online_payment_discount_amount?: number | string | null;
  shipping_fee?: number | string | null;
  notes?: string | null;
};

/** Sunucu: görüntüleme token doğrulandıktan sonra service role ile minimal sipariş okuma. */
export async function fetchOrderIfViewTokenValid(
  orderId: string,
  viewToken: string | null | undefined
): Promise<OrderViewAccessRow | null> {
  if (!supabase || !orderId.trim() || !viewToken) return null;

  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, created_at, total_price, payment_method, payment_status, status, payment_error_message, discount_amount, online_payment_discount_amount, shipping_fee, notes'
    )
    .eq('id', orderId)
    .maybeSingle();

  if (error || !data) return null;

  const createdAt = String(data.created_at);
  if (!verifyOrderViewAccessToken(orderId, createdAt, viewToken)) {
    return null;
  }

  return data as OrderViewAccessRow;
}