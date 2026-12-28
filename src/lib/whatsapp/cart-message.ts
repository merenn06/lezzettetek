import { computeOrderTotals } from '@/lib/shipping/order-totals';
import type { StoredCustomBox } from '@/types/custom-box';

export type WhatsappCartLine = {
  name: string;
  quantity: number;
  unitPrice: number;
};

export type BuildWhatsappCartMessageInput = {
  items: WhatsappCartLine[];
  customBoxes: StoredCustomBox[];
  couponCode?: string | null;
  /** Sitede online ödeme ile kazanılabilecek tutar — bilgi amaçlı, toplama yansımaz */
  onlinePaymentSavingsHint?: number;
  /** Kampanya bu sepette kargoyu sıfırlıyor mu? */
  freeShippingPromo?: boolean;
};

function formatTry(amount: number): string {
  return amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function buildWhatsappCartMessage(input: BuildWhatsappCartMessageInput): string {
  const productSubtotalFromLines = input.items.reduce(
    (s, i) => s + i.unitPrice * i.quantity,
    0
  );
  const boxSubtotal = input.customBoxes.reduce((s, b) => s + b.finalPrice, 0);
  const productSubtotal = productSubtotalFromLines + boxSubtotal;

  const totals = computeOrderTotals({
    productSubtotal,
    couponCode: input.couponCode,
    paymentMethod: null,
    onlinePaymentDiscountPercent: 0,
    freeShippingPromo: input.freeShippingPromo,
  });

  const lines: string[] = ['Merhaba, siparişim için destek istiyorum.', ''];

  if (input.items.length === 0 && input.customBoxes.length === 0) {
    lines.push('Sepetim şu an boş.');
    return lines.join('\n');
  }

  lines.push('*Sepet özeti*');

  for (const item of input.items) {
    const lineTotal = item.unitPrice * item.quantity;
    lines.push(
      `• ${item.name} — ${item.quantity} adet — ${formatTry(lineTotal)} TL`
    );
  }

  for (const box of input.customBoxes) {
    const jarSummary = box.lines
      .filter((l) => l.quantity > 0)
      .map((l) => `${l.displayName}${l.gramaj ? ` (${l.gramaj})` : ''} x${l.quantity}`)
      .join(', ');
    lines.push(
      `• Özel kutu: ${box.label} — ${jarSummary || 'içerik'} — ${formatTry(box.finalPrice)} TL`
    );
  }

  lines.push('');
  lines.push(`Ara toplam: ${formatTry(productSubtotal)} TL`);

  if (totals.discountAmount > 0.005) {
    lines.push(`Kupon indirimi: −${formatTry(totals.discountAmount)} TL`);
  }

  if (totals.basketDiscountAmount > 0.005) {
    lines.push(
      `Ekstra sepet indirimi (%${totals.basketDiscountPercent}): −${formatTry(totals.basketDiscountAmount)} TL`
    );
  }

  lines.push(
    `Kargo: ${totals.shippingFee > 0 ? `${formatTry(totals.shippingFee)} TL` : 'Ücretsiz'}`
  );
  lines.push(`*Genel toplam: ${formatTry(totals.total)} TL*`);

  if (input.onlinePaymentSavingsHint != null && input.onlinePaymentSavingsHint > 0.005) {
    lines.push('');
    lines.push(
      `Not: Web sitemizden online kart ile ödeme yaparsanız yaklaşık ${formatTry(
        input.onlinePaymentSavingsHint
      )} TL avantaj sağlayabilirsiniz (WhatsApp siparişinde otomatik uygulanmaz).`
    );
  }

  lines.push('');
  lines.push('Bu mesaj sitedeki sepet bilgilerimden oluşturuldu.');

  return lines.join('\n');
}

export function buildWhatsappProductInquiryMessage(productName: string, pageUrl: string): string {
  return [
    'Merhaba, aşağıdaki ürün hakkında bilgi almak istiyorum.',
    '',
    `Ürün: ${productName}`,
    `Bağlantı: ${pageUrl}`,
  ].join('\n');
}