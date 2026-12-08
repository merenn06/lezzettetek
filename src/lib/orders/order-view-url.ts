/** Temiz teşekkür URL — görüntüleme token'ı query'de taşınmaz (cookie exchange). */
export function buildThankYouPagePath(
  orderId: string,
  options?: { paymentReview?: boolean }
): string {
  const params = new URLSearchParams({ orderId });
  if (options?.paymentReview) {
    params.set('payment_review', '1');
  }
  return `/tesekkurler?${params.toString()}`;
}

export function buildThankYouSessionExchangePath(
  orderId: string,
  viewToken: string,
  options?: { paymentReview?: boolean }
): string {
  const params = new URLSearchParams({
    orderId,
    viewToken,
  });
  if (options?.paymentReview) {
    params.set('payment_review', '1');
  }
  return `/api/orders/thank-you-session?${params.toString()}`;
}