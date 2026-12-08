/** iyzico callback başarı güncellemesi — bu status değerlerinde yakalanır. */
export const IYZICO_PAYABLE_CAPTURE_STATUSES = [
  'pending_payment',
  'payment_failed',
] as const;

/**
 * PostgREST: `.neq('payment_status','paid')` NULL satırları seçmez.
 * payable güncellemelerde `.or(...)` ile birlikte kullanın.
 */
export const IYZICO_NOT_PAID_PAYMENT_STATUS_OR =
  'payment_status.is.null,payment_status.neq.paid';

export type IyzicoPayableCaptureStatus =
  (typeof IYZICO_PAYABLE_CAPTURE_STATUSES)[number];

export function isOrderPayableForIyzicoCapture(order: {
  status?: string | null;
  payment_status?: string | null;
}): boolean {
  const status = String(order.status ?? '');
  if (
    !IYZICO_PAYABLE_CAPTURE_STATUSES.includes(
      status as IyzicoPayableCaptureStatus
    )
  ) {
    return false;
  }
  return order.payment_status !== 'paid';
}