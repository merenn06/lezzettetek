import { normalizePhoneTR } from '@/lib/phone/normalizePhoneTR';

const PHONE_AUTH_EMAIL_SUFFIX = '@phone.lezzettetek.local';

export function phoneToEmail(phone: string): string {
  const normalized = normalizePhoneTR(phone);
  return `p${normalized.replace(/^\+/, '')}${PHONE_AUTH_EMAIL_SUFFIX}`;
}

/** Supabase Auth’ta telefon kaydı için üretilen adres; gerçek e-posta doğrulaması sayılmaz. */
export function isSyntheticPhoneAuthEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(PHONE_AUTH_EMAIL_SUFFIX);
}
