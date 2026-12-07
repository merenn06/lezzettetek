export function formatOrderPaymentMethodLabel(input: {
  payment_method: string;
  shipping_payment_type?: string | null;
}): string {
  const method = input.payment_method;
  if (method === 'iyzico') return 'Kredi / banka kartı (iyzico)';
  if (method === 'havale') return 'Havale / EFT';
  if (method === 'kapida' || method === 'cod') {
    if (input.shipping_payment_type === 'cash') return 'Kapıda nakit ödeme';
    if (input.shipping_payment_type === 'card') return 'Kapıda kart (POS)';
    return 'Kapıda ödeme';
  }
  return method;
}