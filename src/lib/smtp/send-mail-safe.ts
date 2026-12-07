import type { Transporter } from 'nodemailer';
import { checkSmtpEnv, smtpConfigLogLine } from './config';
import { getSmtpTransporter } from './transporter';

export type SafeMailPayload = {
  from: string;
  to: string | string[];
  bcc?: string | string[];
  subject: string;
  text: string;
  html: string;
};

export type SafeMailResult =
  | { ok: true; messageId?: string }
  | { ok: false; error: string; code?: string };

function formatMailError(err: unknown): { message: string; code?: string } {
  if (err && typeof err === 'object') {
    const e = err as { message?: string; code?: string; responseCode?: number };
    const code = e.code ?? (e.responseCode ? String(e.responseCode) : undefined);
    const message = e.message ?? 'SMTP gönderim hatası';
    if (/invalid login|authentication|535|534/i.test(message)) {
      return { message: 'SMTP kimlik doğrulama hatası', code: code ?? 'EAUTH' };
    }
    if (/ECONNREFUSED|ETIMEDOUT|ENOTFOUND|connect/i.test(message)) {
      return { message: 'SMTP bağlantı hatası', code: code ?? 'ECONNECTION' };
    }
    return { message, code };
  }
  return { message: 'SMTP gönderim hatası' };
}

export async function sendMailSafe(
  payload: SafeMailPayload,
  transporterOverride?: Transporter | null
): Promise<SafeMailResult> {
  const check = checkSmtpEnv();
  if (!check.ok) {
    console.error(smtpConfigLogLine());
    return {
      ok: false,
      error: `SMTP yapılandırması eksik: ${check.missing.join(', ')}`,
      code: 'CONFIG',
    };
  }

  const transporter = transporterOverride ?? getSmtpTransporter();
  if (!transporter) {
    return { ok: false, error: 'SMTP transporter oluşturulamadı', code: 'CONFIG' };
  }

  try {
    const info = await transporter.sendMail(payload);
    return { ok: true, messageId: info.messageId };
  } catch (err) {
    const formatted = formatMailError(err);
    console.error('[smtp] send failed', {
      code: formatted.code,
      error: formatted.message,
    });
    return { ok: false, error: formatted.message, code: formatted.code };
  }
}