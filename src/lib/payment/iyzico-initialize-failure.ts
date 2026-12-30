import type { SupabaseClient } from '@supabase/supabase-js';
import {
  IYZICO_NOT_PAID_PAYMENT_STATUS_OR,
  IYZICO_PAYABLE_CAPTURE_STATUSES,
} from '@/lib/payment/iyzico-payable-order';
import { isIyzicoPaidPriceManualReview } from '@/lib/payment/iyzico-manual-review';

export type IyzicoFailure = {
  code?: string | number | null;
  message?: string | null;
};

const GENERIC_MESSAGE =
  'Ödeme şu anda başlatılamadı. Kartınızdan tahsilat yapılmadı. Lütfen tekrar deneyin veya başka bir ödeme yöntemi seçin.';

/** iyzico hatasını müşteriye gösterilecek Türkçe metne çevirir. */
export function iyzicoFailureCustomerMessage(failure: IyzicoFailure): string {
  const code = String(failure.code ?? '').trim();
  const message = String(failure.message ?? '').trim();

  if (/e-?mail|e-?posta/i.test(message)) {
    return 'E-posta adresiniz ödeme sistemi tarafından kabul edilmedi. Lütfen e-posta adresinizi kontrol edip tekrar deneyin.';
  }
  if (!message || code === '1001' || /api bilgileri/i.test(message)) {
    return GENERIC_MESSAGE;
  }
  return `Ödeme başlatılamadı: ${message.replace(/\.+$/, '')}. Kartınızdan tahsilat yapılmadı.`;
}

/**
 * Ödemesi başlatılamayan siparişi silmeden "başarısız" işaretler ve nedeni kaydeder.
 * Ödenmiş veya tutar uyuşmazlığı incelemesindeki siparişe dokunmaz.
 * @returns Sipariş bu çağrıda işaretlendiyse true.
 */
export async function recordIyzicoInitializeFailure(
  sb: SupabaseClient,
  order: { id: string; payment_error_message?: string | null },
  failure: IyzicoFailure
): Promise<boolean> {
  if (isIyzicoPaidPriceManualReview(order)) return false;

  const { data, error } = await sb
    .from('orders')
    .update({
      status: 'payment_failed',
      payment_status: 'failed',
      payment_provider: 'iyzico',
      payment_error_code: failure.code == null ? null : String(failure.code),
      payment_error_message:
        String(failure.message ?? '').trim().slice(0, 500) || 'Ödeme formu oluşturulamadı',
    })
    .eq('id', order.id)
    .in('status', [...IYZICO_PAYABLE_CAPTURE_STATUSES])
    .or(IYZICO_NOT_PAID_PAYMENT_STATUS_OR)
    .select('id');

  if (error) {
    console.error('[iyzico-initialize] Başarısız ödeme kaydedilemedi:', order.id, error);
    return false;
  }
  return Boolean(data?.length);
}
