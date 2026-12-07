import type { Transporter } from 'nodemailer';
import { supabase } from '@/lib/supabaseClient';
import { resolveSmtpConfig } from '@/lib/smtp/config';
import { sendMailSafe } from '@/lib/smtp/send-mail-safe';
import { buildOrderEmailContextFromId } from './build-order-email-context';
import { getOrderAdminNotifyEmails } from './admin-notify';
import { buildOrderConfirmationEmail } from './templates/order-confirmation';
import { buildAdminNewOrderEmail } from './templates/admin-new-order';
import { buildOrderStatusEmail } from './templates/order-status';
import {
  claimOrderEmailSend,
  releaseOrderEmailClaim,
  type OrderEmailClaimField,
} from './order-email-idempotency';

async function sendWithClaim(
  orderId: string,
  field: OrderEmailClaimField,
  send: () => Promise<{ ok: boolean; error?: string }>
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  if (!supabase) {
    return { ok: false, error: 'Supabase yok' };
  }

  const claim = await claimOrderEmailSend(supabase, orderId, field);
  if (claim === 'already_sent') {
    return { ok: true, skipped: true };
  }

  const result = await send();
  if (!result.ok && claim === 'claimed') {
    await releaseOrderEmailClaim(supabase, orderId, field);
  }
  return result;
}

export async function dispatchCustomerOrderConfirmation(
  orderId: string,
  options?: { transporter?: Transporter | null; skipIdempotency?: boolean }
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const ctx = await buildOrderEmailContextFromId(orderId);
  if (!ctx?.customerEmail) {
    console.log('[order-email] confirmation skipped: no email', orderId);
    return { ok: true, skipped: true };
  }

  const config = resolveSmtpConfig();
  if (!config) {
    return { ok: false, error: 'SMTP yapılandırması eksik' };
  }

  const mail = buildOrderConfirmationEmail(ctx);

  const deliver = async () => {
    const res = await sendMailSafe(
      {
        from: config.from,
        to: ctx.customerEmail,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      },
      options?.transporter
    );
    if (!res.ok) console.error('[order-email] confirmation failed', orderId, res.error);
    else console.log('[order-email] confirmation sent', orderId);
    return res;
  };

  if (options?.skipIdempotency) return deliver();

  return sendWithClaim(orderId, 'confirmation_email_sent_at', deliver);
}

export async function dispatchAdminNewOrderNotification(
  orderId: string,
  options?: { transporter?: Transporter | null; skipIdempotency?: boolean }
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const admins = getOrderAdminNotifyEmails();
  if (!admins.length) {
    console.log('[order-email] admin notify skipped: no ORDER_NOTIFY_EMAIL/ADMIN_EMAIL');
    return { ok: true, skipped: true };
  }

  const ctx = await buildOrderEmailContextFromId(orderId);
  if (!ctx) return { ok: false, error: 'Sipariş bulunamadı' };

  const config = resolveSmtpConfig();
  if (!config) return { ok: false, error: 'SMTP yapılandırması eksik' };

  const mail = buildAdminNewOrderEmail(ctx);

  const deliver = async () => {
    const res = await sendMailSafe(
      {
        from: config.from,
        to: admins,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      },
      options?.transporter
    );
    if (!res.ok) console.error('[order-email] admin notify failed', orderId, res.error);
    else console.log('[order-email] admin notify sent', orderId);
    return res;
  };

  if (options?.skipIdempotency) return deliver();

  return sendWithClaim(orderId, 'admin_new_order_email_sent_at', deliver);
}

export async function dispatchOrderStatusEmail(input: {
  orderId: string;
  status: string;
  customerEmail: string;
  customerName: string;
  trackingNumber?: string | null;
  transporter?: Transporter | null;
}): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const config = resolveSmtpConfig();
  if (!config) return { ok: false, error: 'SMTP yapılandırması eksik' };

  const ctx = await buildOrderEmailContextFromId(input.orderId);
  const whatsAppUrl = ctx?.whatsAppUrl ?? 'https://wa.me/905532350634';
  const siteUrl = ctx?.siteUrl ?? 'https://lezzettetek.com';

  const mail = buildOrderStatusEmail({
    customerName: input.customerName,
    orderId: input.orderId,
    status: input.status,
    whatsAppUrl,
    siteUrl,
    trackingNumber: input.trackingNumber,
  });

  const deliver = async () =>
    sendMailSafe(
      {
        from: config.from,
        to: input.customerEmail,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      },
      input.transporter
    );

  if (input.status === 'kargoya_verildi') {
    return sendWithClaim(input.orderId, 'shipping_email_sent_at', deliver);
  }

  const res = await deliver();
  return res;
}

/** Sipariş oluşturma sonrası: kapıda / havale — müşteri + admin. iyzico hariç. */
export async function dispatchEmailsAfterOrderCreate(
  orderId: string,
  paymentMethod: string
): Promise<void> {
  if (paymentMethod === 'iyzico') return;

  await dispatchCustomerOrderConfirmation(orderId);
  await dispatchAdminNewOrderNotification(orderId);
}

/** iyzico ödeme başarılı callback sonrası */
export async function dispatchEmailsAfterIyzicoPaid(orderId: string): Promise<void> {
  await dispatchCustomerOrderConfirmation(orderId);
  await dispatchAdminNewOrderNotification(orderId);
}