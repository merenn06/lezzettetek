/**
 * Online (iyzico) ödemede e-posta zorunludur; iyzico hatalı biçimi errorCode 5 ile reddeder.
 * Kapıda ödeme ve havale bu kuralı kullanmaz.
 */
const EMAIL_PATTERN =
  /^[A-Za-z0-9_%+-]+(?:\.[A-Za-z0-9_%+-]+)*@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

export const ONLINE_PAYMENT_EMAIL_REQUIRED_MESSAGE =
  'Online kartla ödeme için e-posta adresinizi girmeniz gerekir.';

export const ONLINE_PAYMENT_EMAIL_INVALID_MESSAGE =
  'Geçerli bir e-posta adresi girin (örnek: ad@ornek.com). Türkçe karakter ve boşluk kullanmayın.';

export const ONLINE_PAYMENT_EMAIL_ERROR_CODE = 'ONLINE_PAYMENT_EMAIL';

export class OnlinePaymentEmailError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OnlinePaymentEmailError';
  }
}

export type OnlinePaymentEmailResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

export function validateOnlinePaymentEmail(value: unknown): OnlinePaymentEmailResult {
  const email = typeof value === 'string' ? value.trim() : '';
  if (!email) {
    return { ok: false, error: ONLINE_PAYMENT_EMAIL_REQUIRED_MESSAGE };
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email) || /\.local$/i.test(email)) {
    return { ok: false, error: ONLINE_PAYMENT_EMAIL_INVALID_MESSAGE };
  }
  return { ok: true, email };
}
