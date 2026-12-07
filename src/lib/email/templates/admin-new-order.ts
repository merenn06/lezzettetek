import type { OrderEmailContext } from '../order-mail-types';
import { EMAIL_BRAND } from '../brand';
import { buildOrderFinancialPlainText } from '@/lib/orders/order-financial-summary';
import { wrapEmailHtml } from './layout';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildAdminNewOrderEmail(ctx: OrderEmailContext): {
  subject: string;
  html: string;
  text: string;
} {
  const lines = ctx.lineItems
    .map((i) => `${i.title} x${i.quantity} = ${(i.quantity * i.unitPrice).toFixed(2)} ₺`)
    .join('<br/>');

  const body = `
    <h1 style="margin:0 0 12px;font-size:20px;color:${EMAIL_BRAND.olive};">Yeni sipariş</h1>
    <p style="margin:0 0 12px;"><strong>No:</strong> ${ctx.orderId}</p>
    <p style="margin:0 0 12px;"><strong>Müşteri:</strong> ${ctx.customerName} — ${ctx.phone}</p>
    <p style="margin:0 0 12px;"><strong>E-posta:</strong> ${ctx.customerEmail || '—'}</p>
    <p style="margin:0 0 12px;"><strong>Ödeme:</strong> ${ctx.paymentMethodLabel}</p>
    <p style="margin:0 0 12px;line-height:1.5;"><strong>Adres:</strong><br/>${escapeHtml(ctx.addressBlock).replace(/\n/g, '<br/>')}</p>
    <p style="margin:16px 0 8px;font-weight:600;">Satırlar</p>
    <p style="margin:0;font-size:14px;line-height:1.6;">${lines}</p>
    <p style="margin:16px 0 0;font-size:14px;">${buildOrderFinancialPlainText(ctx.financialSummary).join('<br/>')}</p>
  `;

  const text = `
Yeni sipariş: ${ctx.orderId}
Müşteri: ${ctx.customerName} (${ctx.phone})
E-posta: ${ctx.customerEmail || '—'}
Ödeme: ${ctx.paymentMethodLabel}

${ctx.lineItems.map((i) => `- ${i.title} x${i.quantity}`).join('\n')}

${buildOrderFinancialPlainText(ctx.financialSummary).join('\n')}
  `.trim();

  return {
    subject: `Yeni sipariş — ${ctx.orderId}`,
    html: wrapEmailHtml(body),
    text,
  };
}