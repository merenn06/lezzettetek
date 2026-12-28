import { roundCurrency } from '@/lib/coupons';
import { BASE_SHIPPING_FEE } from '@/lib/shipping';
import { basketDiscountFromNotes } from '@/lib/shipping/basket-discount';
import type { OrderTotals } from '@/lib/shipping/order-totals';

export type OrderFinancialSummary = {
  /** Ürün + kutu satır toplamları */
  productSubtotal: number;
  couponDiscount: number;
  /** 6.000 TL üzeri ekstra sepet indirimi */
  basketDiscount: number;
  onlinePaymentDiscount: number;
  /** NULL: geçmiş sipariş — kargo satırı gösterilmez */
  shippingFee: number | null;
  grandTotal: number;
  showShippingRow: boolean;
};

function toMoney(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) ? roundCurrency(n) : 0;
}

/** Sunucu hesabından yeni sipariş snapshot'ı */
export function buildOrderFinancialSummaryFromTotals(
  totals: OrderTotals,
  linesProductSubtotal: number
): OrderFinancialSummary {
  const shippingFee = normalizeCustomerShippingFeeSnapshot(totals.shippingFee);
  return {
    productSubtotal: roundCurrency(linesProductSubtotal),
    couponDiscount: totals.discountAmount,
    basketDiscount: totals.basketDiscountAmount,
    onlinePaymentDiscount: totals.onlinePaymentDiscountAmount,
    shippingFee,
    grandTotal: totals.total,
    showShippingRow: true,
  };
}

/** Yalnızca yeni sipariş kaydı için; geçmiş siparişler eski ücretle (ör. 100 TL) okunabilir. */
export function normalizeCustomerShippingFeeSnapshot(fee: number): 0 | typeof BASE_SHIPPING_FEE {
  const n = roundCurrency(Math.max(0, fee));
  if (n === 0) return 0;
  if (n === BASE_SHIPPING_FEE) return BASE_SHIPPING_FEE;
  throw new Error(`Geçersiz müşteri kargo snapshot: ${fee}`);
}

export function sumOrderLinesProductSubtotal(input: {
  orderItems: Array<{ line_total: number }>;
  customBoxes: Array<{ final_price: number }>;
}): number {
  const itemsSum = input.orderItems.reduce((s, i) => s + toMoney(i.line_total), 0);
  const boxSum = input.customBoxes.reduce((s, b) => s + toMoney(b.final_price), 0);
  return roundCurrency(itemsSum + boxSum);
}

/** Kayıtlı sipariş — shipping_fee NULL ise kargo tahmini yapılmaz */
export function buildOrderFinancialSummaryFromStoredOrder(
  order: {
    total_price: number | string;
    discount_amount?: number | string | null;
    online_payment_discount_amount?: number | string | null;
    shipping_fee?: number | string | null;
    notes?: string | null;
  },
  linesProductSubtotal: number
): OrderFinancialSummary {
  const rawShipping = order.shipping_fee;
  const hasShipping =
    rawShipping !== null &&
    rawShipping !== undefined &&
    rawShipping !== '' &&
    Number.isFinite(Number(rawShipping));

  let shippingFee: number | null = null;
  if (hasShipping) {
    shippingFee = Math.max(0, toMoney(rawShipping));
  }

  return {
    productSubtotal: roundCurrency(linesProductSubtotal),
    couponDiscount: toMoney(order.discount_amount),
    basketDiscount: basketDiscountFromNotes(order.notes),
    onlinePaymentDiscount: toMoney(order.online_payment_discount_amount),
    shippingFee,
    grandTotal: toMoney(order.total_price),
    showShippingRow: hasShipping,
  };
}

export function formatShippingFeeLabel(shippingFee: number | null): string {
  if (shippingFee === null) return '—';
  if (shippingFee <= 0) return 'Ücretsiz Kargo';
  return `${shippingFee.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₺`;
}

/** Kupon yokken kargo yalnızca bir kez genel toplama eklenir */
export function assertRetailShippingNotDoubleCharged(totals: OrderTotals): void {
  if (totals.totalDiscountAmount > 0) {
    return;
  }
  const expected = roundCurrency(
    totals.shippingEligibleSubtotal + totals.shippingFee + totals.codFee
  );
  if (Math.abs(totals.total - expected) > 0.02) {
    throw new Error(
      `Kargo çift sayımı şüphesi: total=${totals.total}, expected=${expected}`
    );
  }
}

export function buildOrderFinancialPlainText(summary: OrderFinancialSummary): string[] {
  const lines: string[] = [
    `Ürün toplamı: ${summary.productSubtotal.toFixed(2)} ₺`,
  ];
  if (summary.couponDiscount > 0) {
    lines.push(`Kupon indirimi: −${summary.couponDiscount.toFixed(2)} ₺`);
  }
  if (summary.basketDiscount > 0) {
    lines.push(`Ekstra sepet indirimi: −${summary.basketDiscount.toFixed(2)} ₺`);
  }
  if (summary.onlinePaymentDiscount > 0) {
    lines.push(`Online ödeme indirimi: −${summary.onlinePaymentDiscount.toFixed(2)} ₺`);
  }
  if (summary.showShippingRow) {
    lines.push(
      `Kargo: ${summary.shippingFee === 0 ? 'Ücretsiz Kargo' : `${summary.shippingFee!.toFixed(2)} ₺`}`
    );
  }
  lines.push(`Genel toplam: ${summary.grandTotal.toFixed(2)} ₺`);
  return lines;
}

export function buildOrderFinancialHtmlRows(summary: OrderFinancialSummary): string {
  const row = (label: string, value: string, emphasize = false) =>
    `<tr>
      <td colspan="3" style="padding: 6px 8px; text-align: right; ${
        emphasize ? 'font-weight: bold; border-top: 2px solid #e5e7eb;' : ''
      }">${label}</td>
      <td style="padding: 6px 8px; text-align: right; ${
        emphasize ? 'font-weight: bold; border-top: 2px solid #e5e7eb;' : ''
      }">${value}</td>
    </tr>`;

  const parts: string[] = [
    row('Ürün toplamı:', `${summary.productSubtotal.toFixed(2)} ₺`),
  ];
  if (summary.couponDiscount > 0) {
    parts.push(row('Kupon indirimi:', `−${summary.couponDiscount.toFixed(2)} ₺`));
  }
  if (summary.basketDiscount > 0) {
    parts.push(row('Ekstra sepet indirimi:', `−${summary.basketDiscount.toFixed(2)} ₺`));
  }
  if (summary.onlinePaymentDiscount > 0) {
    parts.push(
      row('Online ödeme indirimi:', `−${summary.onlinePaymentDiscount.toFixed(2)} ₺`)
    );
  }
  if (summary.showShippingRow) {
    const ship =
      summary.shippingFee === 0
        ? 'Ücretsiz Kargo'
        : `${summary.shippingFee!.toFixed(2)} ₺`;
    parts.push(row('Kargo:', ship));
  }
  parts.push(row('Genel toplam:', `${summary.grandTotal.toFixed(2)} ₺`, true));
  return parts.join('');
}