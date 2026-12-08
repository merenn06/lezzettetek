import type { User } from '@supabase/supabase-js';
import { isSyntheticPhoneAuthEmail } from '@/lib/auth/phoneEmail';

/** Müşteri sipariş listesi/detayı geçici olarak kapalı (hotfix). */
export function isCustomerOrderAccessDisabled(): boolean {
  return process.env.CUSTOMER_ORDERS_ACCESS_DISABLED === 'true';
}

/** Sentetik telefon e-postası veya onaysız gerçek e-posta siparişe bağlanmaz. */
export function canLinkOrderToAuthenticatedUser(user: User | null | undefined): boolean {
  if (!user?.id) return false;
  const email = user.email?.trim();
  if (!email || isSyntheticPhoneAuthEmail(email)) return false;
  if (!user.email_confirmed_at) return false;
  return true;
}

export function resolveOrderLinkUserId(user: User | null | undefined): string | null {
  return canLinkOrderToAuthenticatedUser(user) ? user!.id : null;
}