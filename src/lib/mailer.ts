/**
 * @deprecated Prefer `@/lib/email/dispatch-order-emails` — bu dosya geriye dönük importlar için ince sarmalayıcı.
 */
import type { OrderFinancialSummary } from '@/lib/orders/order-financial-summary';
import {
  dispatchOrderStatusEmail,
  dispatchCustomerOrderConfirmation,
} from '@/lib/email/dispatch-order-emails';

interface SendOrderStatusEmailParams {
  to: string;
  orderId: string;
  customerName: string;
  status: string;
  trackingNumber?: string | null;
}

export async function sendOrderStatusEmail({
  to,
  orderId,
  customerName,
  status,
  trackingNumber,
}: SendOrderStatusEmailParams): Promise<void> {
  const result = await dispatchOrderStatusEmail({
    orderId,
    status,
    customerEmail: to,
    customerName,
    trackingNumber,
  });
  if (!result.ok && !result.skipped) {
    throw new Error(result.error ?? 'Durum e-postası gönderilemedi');
  }
}

interface SendOrderConfirmationEmailParams {
  to: string;
  orderId: string;
  customerName: string;
  totalPrice: number;
  financialSummary: OrderFinancialSummary;
  items: Array<{
    product_name: string;
    quantity: number;
    unit_price: number;
  }>;
}

/** Eski API — yeni siparişler `dispatchCustomerOrderConfirmation(orderId)` kullanır. */
export async function sendOrderConfirmationEmail({
  orderId,
}: SendOrderConfirmationEmailParams): Promise<void> {
  const result = await dispatchCustomerOrderConfirmation(orderId, {
    skipIdempotency: true,
  });
  if (!result.ok && !result.skipped) {
    throw new Error(result.error ?? 'Onay e-postası gönderilemedi');
  }
}