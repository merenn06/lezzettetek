import type { SupabaseClient } from '@supabase/supabase-js';
import { retrieveIyzicoPaymentDetail } from '@/lib/iyzico/payment-detail';
import {
  findOtherOrderWithIyzicoPaymentId,
  validateIyzicoPaymentDetailBinding,
} from '@/lib/payment/iyzico-callback-guards';
import { reconcileIyzicoPaidOrder } from '@/lib/payment/iyzico-reconcile-paid-order';
import { fulfillIyzicoPaidOrder } from '@/lib/payment/iyzico-fulfill-paid-order';
import { getConfiguredSiteHostname } from '@/lib/meta/measurement-environment';
import {
  computeIyzicoCheckoutTotals,
  iyzicoTotalMatchesStoredOrder,
} from '@/lib/payment/iyzico-order-total';
import { splitOrderItemsForIyzico } from '@/lib/payment/iyzico-basket';
import { fetchOnlinePaymentDiscountSettings } from '@/lib/payment/online-discount-settings';

export type RecoverStuckIyzicoPaidOrderInput = {
  orderId: string;
  iyzicoPaymentId: string;
  /** Beklenen tutar (TL); panel / sipariş ile doğrulanır */
  expectedPaidPrice: number;
};

export type RecoverStuckIyzicoPaidOrderResult = {
  ok: boolean;
  phase:
    | 'already_paid'
    | 'verified'
    | 'reconciled'
    | 'fulfilled'
    | 'failed';
  message: string;
  fulfill?: Awaited<ReturnType<typeof fulfillIyzicoPaidOrder>>;
};

/**
 * Callback kaçıran SUCCESS ödemeleri: iyzico /payment/detail ile doğrula, DB güncelle, fulfillment (tekrar tahsilat yok).
 */
export async function recoverStuckIyzicoPaidOrder(
  sb: SupabaseClient,
  input: RecoverStuckIyzicoPaidOrderInput
): Promise<RecoverStuckIyzicoPaidOrderResult> {
  const orderId = input.orderId.trim();
  const paymentId = input.iyzicoPaymentId.trim();

  const { data: order } = await sb
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();

  if (!order) {
    return { ok: false, phase: 'failed', message: 'Sipariş bulunamadı' };
  }
  if (order.payment_method !== 'iyzico') {
    return { ok: false, phase: 'failed', message: 'Sipariş iyzico değil' };
  }

  if (order.status === 'paid' || order.payment_status === 'paid') {
    const fulfill = await fulfillIyzicoPaidOrder(sb, orderId, {
      measurementRequestHost: getConfiguredSiteHostname(),
    });
    return {
      ok: fulfill.ok,
      phase: 'already_paid',
      message: 'Sipariş zaten paid; eksik fulfillment adımları tamamlandı',
      fulfill,
    };
  }

  const other = await findOtherOrderWithIyzicoPaymentId(sb, paymentId, orderId);
  if (other) {
    return {
      ok: false,
      phase: 'failed',
      message: `Payment ID başka siparişte kayıtlı: ${other}`,
    };
  }

  let detail;
  try {
    detail = await retrieveIyzicoPaymentDetail(paymentId, {
      conversationId: orderId,
      paymentConversationId: orderId,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, phase: 'failed', message: `iyzico detail: ${message}` };
  }

  if (detail.status !== 'success' || detail.paymentStatus !== 'SUCCESS') {
    return {
      ok: false,
      phase: 'failed',
      message: `iyzico ödeme SUCCESS değil: ${detail.paymentStatus ?? detail.status}`,
    };
  }

  if (detail.paymentId && detail.paymentId !== paymentId) {
    return {
      ok: false,
      phase: 'failed',
      message: 'iyzico paymentId yanıtı istek ile uyuşmuyor',
    };
  }

  const binding = validateIyzicoPaymentDetailBinding({
    orderId,
    detail: {
      conversationId: detail.conversationId,
      basketId: detail.basketId,
      paymentConversationId: detail.paymentConversationId,
    },
  });
  if (!binding.ok) {
    return {
      ok: false,
      phase: 'failed',
      message: binding.message,
    };
  }

  const paidNum = parseFloat(String(detail.paidPrice ?? detail.price ?? ''));
  if (!iyzicoTotalMatchesStoredOrder(paidNum, input.expectedPaidPrice)) {
    const { data: items } = await sb
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);
    if (items?.length) {
      const { productSubtotal, boxSubtotal } = splitOrderItemsForIyzico(items);
      const onlineSettings = await fetchOnlinePaymentDiscountSettings();
      const expected = computeIyzicoCheckoutTotals({
        productSubtotal,
        boxSubtotal,
        campaignCode: order.campaign_code,
        order,
        onlineSettings,
      }).total;
      if (!iyzicoTotalMatchesStoredOrder(paidNum, expected)) {
        return {
          ok: false,
          phase: 'failed',
          message: `Tutar uyuşmazlığı: iyzico=${paidNum} beklenen=${expected}`,
        };
      }
    } else if (!iyzicoTotalMatchesStoredOrder(paidNum, Number(order.total_price))) {
      return {
        ok: false,
        phase: 'failed',
        message: `Tutar uyuşmazlığı: iyzico=${paidNum} sipariş=${order.total_price}`,
      };
    }
  }

  const reconciled = await reconcileIyzicoPaidOrder(sb, {
    orderId,
    iyzicoPaymentId: paymentId,
    paidPrice: paidNum,
    paymentToken: order.payment_token ?? null,
  });

  if (!reconciled.ok) {
    return {
      ok: false,
      phase: 'failed',
      message: reconciled.reason,
    };
  }

  const fulfill = await fulfillIyzicoPaidOrder(sb, orderId, {
    measurementRequestHost: getConfiguredSiteHostname(),
  });
  return {
    ok: fulfill.ok,
    phase: reconciled.alreadyPaid ? 'already_paid' : 'fulfilled',
    message: reconciled.alreadyPaid
      ? 'Zaten ödenmişti; fulfillment tekrarlandı'
      : 'Sipariş paid yapıldı ve fulfillment çalıştırıldı',
    fulfill,
  };
}