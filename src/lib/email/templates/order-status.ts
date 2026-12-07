import { EMAIL_BRAND } from '../brand';
import { buildYurticiTrackingUrl } from '../yurtici-tracking';
import { emailButton, wrapEmailHtml } from './layout';

const STATUS_LABELS: Record<string, string> = {
  yeni: 'Yeni',
  hazirlaniyor: 'Hazırlanıyor',
  kargoya_verildi: 'Kargoya verildi',
  tamamlandi: 'Tamamlandı',
  iptal: 'İptal edildi',
};

export type OrderStatusEmailInput = {
  customerName: string;
  orderId: string;
  status: string;
  whatsAppUrl: string;
  siteUrl: string;
  trackingNumber?: string | null;
};

export function buildOrderStatusEmail(input: OrderStatusEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const statusLabel = STATUS_LABELS[input.status] ?? input.status;
  const name = input.customerName || 'Değerli Müşterimiz';
  const isShipped = input.status === 'kargoya_verildi';
  const tracking = input.trackingNumber?.trim();

  const trackingBlock =
    isShipped && tracking
      ? (() => {
          const url = buildYurticiTrackingUrl(tracking);
          return `
        <div style="margin:20px 0;padding:16px;background:${EMAIL_BRAND.cream};border-radius:8px;border:1px solid ${EMAIL_BRAND.border};">
          <p style="margin:0 0 8px;"><strong>Yurtiçi Kargo takip no:</strong> ${tracking}</p>
          ${emailButton(url, 'Kargonuzu takip edin')}
        </div>`;
        })()
      : '';

  const subject =
    isShipped && tracking
      ? 'Tek Lezzet — Siparişiniz kargoya verildi'
      : 'Tek Lezzet — Sipariş durumu güncellendi';

  const body = `
    <h1 style="margin:0 0 12px;font-size:22px;color:${EMAIL_BRAND.olive};">${isShipped ? 'Siparişiniz yola çıktı' : 'Sipariş durumu güncellendi'}</h1>
    <p style="margin:0 0 16px;line-height:1.5;">Merhaba ${name},</p>
    <p style="margin:0 0 16px;line-height:1.5;">Siparişinizin güncel durumu: <strong>${statusLabel}</strong></p>
    <p style="margin:0 0 8px;"><strong>Sipariş no:</strong> ${input.orderId}</p>
    ${trackingBlock}
    ${emailButton(input.whatsAppUrl, 'WhatsApp destek')}
  `;

  const trackingPlain =
    isShipped && tracking
      ? `\nYurtiçi Kargo takip no: ${tracking}\nTakip: ${buildYurticiTrackingUrl(tracking)}\n`
      : '';

  const text = `
${subject}

Merhaba ${name},

Sipariş no: ${input.orderId}
Durum: ${statusLabel}
${trackingPlain}
WhatsApp: ${input.whatsAppUrl}
Site: ${input.siteUrl}
  `.trim();

  return { subject, html: wrapEmailHtml(body), text };
}