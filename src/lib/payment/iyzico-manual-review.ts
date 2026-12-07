/** iyzico SUCCESS + sunucu tutar uyuşmazlığı — manuel ödeme incelemesi. */
export function isIyzicoPaidPriceManualReview(order: {
  payment_error_message?: string | null;
} | null | undefined): boolean {
  if (!order) return false;
  return String(order.payment_error_message ?? '')
    .toLowerCase()
    .includes('paid_price_mismatch');
}

export function parsePaidPriceMismatchDetails(message: string | null | undefined): {
  paid: number | null;
  expected: number | null;
} {
  const raw = String(message ?? '');
  const paidMatch = raw.match(/paid=([0-9.]+)/);
  const expectedMatch = raw.match(/expected=([0-9.]+)/);
  return {
    paid: paidMatch ? Number(paidMatch[1]) : null,
    expected: expectedMatch ? Number(expectedMatch[1]) : null,
  };
}