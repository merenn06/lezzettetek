import type { OrderEmailContext } from '../order-mail-types';
import {
  formatHavaleBankHtml,
  formatHavaleBankPlain,
  resolveHavaleBankDetails,
} from '../havale-bank-details';
import { EMAIL_BRAND } from '../brand';
import {
  buildOrderFinancialHtmlRows,
  buildOrderFinancialPlainText,
} from '@/lib/orders/order-financial-summary';
import { emailButton, wrapEmailHtml } from './layout';

function formatOrderDateTr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      dateStyle: 'long',
      timeStyle: 'short',
      timeZone: 'Europe/Istanbul',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderLineItemsHtml(items: OrderEmailContext['lineItems']): string {
  return items
    .map((item) => {
      const lineTotal = item.quantity * item.unitPrice;
      const details = (item.detailLines ?? [])
        .map(
          (d) =>
            `<div style="font-size:12px;color:${EMAIL_BRAND.muted};margin-top:4px;">${escapeHtml(d)}</div>`
        )
        .join('');
      return `<tr>
        <td style="padding:10px 8px;border-bottom:1px solid ${EMAIL_BRAND.border};vertical-align:top;">
          ${escapeHtml(item.title)}
          ${details}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid ${EMAIL_BRAND.border};text-align:center;vertical-align:top;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid ${EMAIL_BRAND.border};text-align:right;vertical-align:top;">${item.unitPrice.toFixed(2)} ₺</td>
        <td style="padding:10px 8px;border-bottom:1px solid ${EMAIL_BRAND.border};text-align:right;vertical-align:top;">${lineTotal.toFixed(2)} ₺</td>
      </tr>`;
    })
    .join('');
}

function renderLineItemsPlain(items: OrderEmailContext['lineItems']): string {
  return items
    .map((item) => {
      const details = (item.detailLines ?? []).map((d) => `    ${d}`).join('\n');
      const main = `- ${item.title} x${item.quantity} @ ${item.unitPrice.toFixed(2)} ₺`;
      return details ? `${main}\n${details}` : main;
    })
    .join('\n');
}

export function buildOrderConfirmationEmail(ctx: OrderEmailContext): {
  subject: string;
  html: string;
  text: string;
} {
  const name = ctx.customerName || 'Değerli Müşterimiz';
  const orderDate = formatOrderDateTr(ctx.createdAt);
  const havale = ctx.showHavaleBankBlock ? resolveHavaleBankDetails() : null;

  const havaleHtml = havale
    ? `<div style="margin:20px 0;padding:16px;background:${EMAIL_BRAND.cream};border-radius:8px;border:1px solid ${EMAIL_BRAND.border};">
        <h3 style="margin:0 0 12px;color:${EMAIL_BRAND.olive};font-size:16px;">Havale / EFT bilgileri</h3>
        ${formatHavaleBankHtml(havale)}
        <p style="margin:12px 0 0;font-size:13px;color:${EMAIL_BRAND.muted};">Açıklama alanına sipariş numaranızı (<strong>${escapeHtml(ctx.orderId)}</strong>) yazınız.</p>
      </div>`
    : '';

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;color:${EMAIL_BRAND.olive};">Siparişiniz alındı</h1>
    <p style="margin:0 0 16px;line-height:1.5;">Merhaba ${escapeHtml(name)},</p>
    <p style="margin:0 0 20px;line-height:1.5;">Siparişiniz bize ulaştı. Teşekkür ederiz.</p>
    <div style="padding:14px 16px;background:${EMAIL_BRAND.cream};border-radius:8px;margin-bottom:20px;">
      <p style="margin:4px 0;"><strong>Sipariş no:</strong> ${escapeHtml(ctx.orderId)}</p>
      <p style="margin:4px 0;"><strong>Sipariş tarihi:</strong> ${escapeHtml(orderDate)}</p>
      <p style="margin:4px 0;"><strong>Ödeme:</strong> ${escapeHtml(ctx.paymentMethodLabel)}</p>
    </div>
  <h2 style="margin:24px 0 12px;font-size:17px;color:${EMAIL_BRAND.olive};">Ürünler</h2>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:14px;">
    <thead>
      <tr style="background:${EMAIL_BRAND.cream};">
        <th style="padding:8px;text-align:left;">Ürün</th>
        <th style="padding:8px;text-align:center;">Adet</th>
        <th style="padding:8px;text-align:right;">Birim</th>
        <th style="padding:8px;text-align:right;">Toplam</th>
      </tr>
    </thead>
    <tbody>${renderLineItemsHtml(ctx.lineItems)}</tbody>
    <tfoot>${buildOrderFinancialHtmlRows(ctx.financialSummary)}</tfoot>
  </table>
  ${havaleHtml}
  <h2 style="margin:24px 0 12px;font-size:17px;color:${EMAIL_BRAND.olive};">Teslimat adresi</h2>
  <p style="margin:0;line-height:1.6;white-space:pre-line;">${escapeHtml(ctx.addressBlock)}</p>
  ${emailButton(ctx.whatsAppUrl, 'WhatsApp destek')}
  <p style="margin:20px 0 0;font-size:14px;color:${EMAIL_BRAND.muted};">Sorularınız için WhatsApp hattımızdan veya <a href="${ctx.siteUrl}" style="color:${EMAIL_BRAND.olive};">lezzettetek.com</a> üzerinden bize ulaşabilirsiniz.</p>
  `;

  const havalePlain = havale
    ? [
        '',
        'Havale / EFT bilgileri:',
        ...formatHavaleBankPlain(havale),
        `Açıklama: ${ctx.orderId}`,
      ].join('\n')
    : '';

  const text = `
Siparişiniz alındı

Merhaba ${name},

Sipariş no: ${ctx.orderId}
Sipariş tarihi: ${orderDate}
Ödeme: ${ctx.paymentMethodLabel}

Ürünler:
${renderLineItemsPlain(ctx.lineItems)}

${buildOrderFinancialPlainText(ctx.financialSummary).join('\n')}
${havalePlain}

Teslimat adresi:
${ctx.addressBlock}

WhatsApp: ${ctx.whatsAppUrl}
Site: ${ctx.siteUrl}
  `.trim();

  return {
    subject: 'Tek Lezzet — Siparişiniz alındı',
    html: wrapEmailHtml(body),
    text,
  };
}