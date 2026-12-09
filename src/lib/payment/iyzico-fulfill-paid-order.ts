import type { SupabaseClient } from '@supabase/supabase-js';
import { sendOrderPurchaseCapi } from '@/lib/meta/send-order-purchase-capi';
import { createYurticiShipmentForOrder } from '@/lib/shipping/yurtici';
import { recommitCustomBoxStockAfterLatePayment } from '@/lib/custom-box/recommit-order-stock';
import { fetchOrderPurchaseAnalyticsLines } from '@/lib/analytics/fetch-order-purchase-lines';
import { dispatchEmailsAfterIyzicoPaid } from '@/lib/email/dispatch-order-emails';

export type IyzicoFulfillPaidOrderStep =
  | 'recommit_stock'
  | 'purchase_capi'
  | 'emails'
  | 'yurtici_shipment';

export type IyzicoFulfillPaidOrderResult = {
  ok: boolean;
  steps: Partial<
    Record<
      IyzicoFulfillPaidOrderStep,
      { ok: boolean; skipped?: boolean; error?: string }
    >
  >;
};

/**
 * Başarılı iyzico ödemesi sonrası yan etkiler (idempotent claim'ler ile güvenli tekrar).
 */
export type FulfillIyzicoPaidOrderOptions = {
  measurementRequestHost?: string | null;
};

export async function fulfillIyzicoPaidOrder(
  sb: SupabaseClient,
  orderId: string,
  options: FulfillIyzicoPaidOrderOptions = {}
): Promise<IyzicoFulfillPaidOrderResult> {
  const steps: IyzicoFulfillPaidOrderResult['steps'] = {};

  try {
    await recommitCustomBoxStockAfterLatePayment(sb, orderId);
    steps.recommit_stock = { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    steps.recommit_stock = { ok: false, error: message };
  }

  const { data: purchaseOrder } = await sb
    .from('orders')
    .select('id, total_price, customer_name, phone, email, city, district')
    .eq('id', orderId)
    .maybeSingle();

  try {
    const purchaseAnalytics = await fetchOrderPurchaseAnalyticsLines(orderId);
    await sendOrderPurchaseCapi({
      measurementRequestHost: options.measurementRequestHost,
      order: purchaseOrder ?? { id: orderId },
      items: purchaseAnalytics?.metaItems ?? [],
      snapshot: null,
      requireDbClaim: true,
    });
    steps.purchase_capi = { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    steps.purchase_capi = { ok: false, error: message };
  }

  try {
    await dispatchEmailsAfterIyzicoPaid(orderId);
    steps.emails = { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    steps.emails = { ok: false, error: message };
  }

  try {
    const shipmentResult = await createYurticiShipmentForOrder(orderId);
    if (shipmentResult.ok) {
      steps.yurtici_shipment = { ok: true };
    } else {
      steps.yurtici_shipment = {
        ok: false,
        error: shipmentResult.error ?? 'shipment failed',
      };
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    steps.yurtici_shipment = { ok: false, error: message };
  }

  const ok = Object.values(steps).every((s) => s?.ok !== false);
  return { ok, steps };
}