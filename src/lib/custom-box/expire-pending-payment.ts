import type { SupabaseClient } from '@supabase/supabase-js';
import { restoreCustomBoxStockForCancelledOrder } from './restore-order-stock';
import { IYZICO_NOT_PAID_PAYMENT_STATUS_OR } from '@/lib/payment/iyzico-payable-order';

const DEFAULT_TTL_MINUTES = 120;

export function getPendingPaymentTtlMs(): number {
  const raw = process.env.CUSTOM_BOX_PENDING_PAYMENT_TTL_MINUTES;
  const minutes = raw ? Number(raw) : DEFAULT_TTL_MINUTES;
  if (!Number.isFinite(minutes) || minutes < 15) {
    return DEFAULT_TTL_MINUTES * 60_000;
  }
  return minutes * 60_000;
}

export type ExpirePendingPaymentResult = {
  scanned: number;
  expired: string[];
};

/**
 * pending_payment iyzico siparişlerini zaman aşımına uğratır; yalnızca hâlâ pending olanlarda stok iadesi.
 * Ödeme tamamlanmış (paid) siparişlere dokunmaz.
 */
export async function expireStalePendingPaymentOrders(
  sb: SupabaseClient
): Promise<ExpirePendingPaymentResult> {
  const cutoff = new Date(Date.now() - getPendingPaymentTtlMs()).toISOString();

  const { data: stale, error } = await sb
    .from('orders')
    .select('id')
    .eq('status', 'pending_payment')
    .eq('payment_method', 'iyzico')
    .lt('created_at', cutoff)
    .limit(50);

  if (error || !stale?.length) {
    return { scanned: 0, expired: [] };
  }

  const expired: string[] = [];

  for (const row of stale) {
    const orderId = String(row.id);

    const { data: updated, error: updErr } = await sb
      .from('orders')
      .update({
        status: 'payment_failed',
        payment_status: 'failed',
      })
      .eq('id', orderId)
      .eq('status', 'pending_payment')
      .or(IYZICO_NOT_PAID_PAYMENT_STATUS_OR)
      .select('id');

    if (updErr || !updated?.length) continue;

    await restoreCustomBoxStockForCancelledOrder(orderId);
    expired.push(orderId);
  }

  return { scanned: stale.length, expired };
}