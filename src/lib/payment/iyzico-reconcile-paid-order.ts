import type { SupabaseClient } from '@supabase/supabase-js';
import { findOtherOrderWithIyzicoPaymentId } from '@/lib/payment/iyzico-callback-guards';
import {
  IYZICO_NOT_PAID_PAYMENT_STATUS_OR,
  IYZICO_PAYABLE_CAPTURE_STATUSES,
} from '@/lib/payment/iyzico-payable-order';

export type ReconcileIyzicoPaidOrderInput = {
  orderId: string;
  /** iyzico retrieve sonucu veya panelden doğrulanmış ödeme kimliği */
  iyzicoPaymentId: string;
  paidPrice: number;
  /** Opsiyonel: callback form token */
  paymentToken?: string | null;
};

export type ReconcileIyzicoPaidOrderResult =
  | { ok: true; alreadyPaid: boolean }
  | { ok: false; reason: string };

/**
 * Callback kaçırdığında (ör. payment_status NULL filtresi) tekrar tahsilat olmadan siparişi paid yapar.
 * Deploy sonrası tek seferlik operasyon veya admin script için.
 */
export async function reconcileIyzicoPaidOrder(
  sb: SupabaseClient,
  input: ReconcileIyzicoPaidOrderInput
): Promise<ReconcileIyzicoPaidOrderResult> {
  const orderId = input.orderId.trim();
  const paymentId = input.iyzicoPaymentId.trim();
  if (!orderId || !paymentId) {
    return { ok: false, reason: 'orderId ve iyzicoPaymentId zorunlu' };
  }
  if (!Number.isFinite(input.paidPrice) || input.paidPrice <= 0) {
    return { ok: false, reason: 'paidPrice geçersiz' };
  }

  const { data: existing } = await sb
    .from('orders')
    .select('id, status, payment_status, payment_method')
    .eq('id', orderId)
    .maybeSingle();

  if (!existing) return { ok: false, reason: 'sipariş bulunamadı' };
  if (existing.payment_method !== 'iyzico') {
    return { ok: false, reason: 'iyzico siparişi değil' };
  }
  if (
    existing.status === 'paid' ||
    existing.payment_status === 'paid'
  ) {
    return { ok: true, alreadyPaid: true };
  }

  const otherOrder = await findOtherOrderWithIyzicoPaymentId(
    sb,
    paymentId,
    orderId
  );
  if (otherOrder) {
    return {
      ok: false,
      reason: `iyzico_payment_id başka siparişte: ${otherOrder}`,
    };
  }

  const updateData: Record<string, unknown> = {
    status: 'paid',
    payment_provider: 'iyzico',
    payment_status: 'paid',
    paid_at: new Date().toISOString(),
    iyzico_payment_id: paymentId,
    total_price: input.paidPrice,
  };
  if (input.paymentToken) {
    updateData.payment_token = input.paymentToken;
  }

  const { data: rows, error } = await sb
    .from('orders')
    .update(updateData)
    .eq('id', orderId)
    .in('status', [...IYZICO_PAYABLE_CAPTURE_STATUSES])
    .or(IYZICO_NOT_PAID_PAYMENT_STATUS_OR)
    .select('id');

  if (error) return { ok: false, reason: error.message };
  if (!rows?.length) {
    return {
      ok: false,
      reason: 'güncelleme uygulanamadı (durum artık uygun değil)',
    };
  }

  return { ok: true, alreadyPaid: false };
}