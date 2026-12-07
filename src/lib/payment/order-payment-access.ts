import { createHmac, timingSafeEqual } from 'node:crypto';
import type { AuthenticatedAdmin } from '@/lib/auth/require-admin';

const PAYABLE_IYZICO_STATUSES = new Set(['pending_payment', 'payment_failed']);

export type OrderPaymentAccessOrder = {
  id: string;
  created_at: string;
  payment_method?: string | null;
  status?: string | null;
  email?: string | null;
  customer_email?: string | null;
};

function getOrderPaymentAccessSecret(): string {
  return (
    process.env.ORDER_PAYMENT_ACCESS_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    'dev-order-payment-access-secret'
  );
}

export function createOrderPaymentAccessToken(
  orderId: string,
  createdAt: string
): string {
  const payload = `${orderId}.${createdAt}`;
  return createHmac('sha256', getOrderPaymentAccessSecret())
    .update(payload)
    .digest('base64url');
}

export function verifyOrderPaymentAccessToken(
  orderId: string,
  createdAt: string,
  token: string | null | undefined
): boolean {
  if (!token || typeof token !== 'string' || !orderId || !createdAt) return false;
  const expected = createOrderPaymentAccessToken(orderId, createdAt);
  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(token);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function normalizeEmail(value: string | null | undefined): string | null {
  if (!value || typeof value !== 'string') return null;
  const t = value.trim().toLowerCase();
  return t.length > 0 ? t : null;
}

export function orderEmailMatchesUser(
  order: Pick<OrderPaymentAccessOrder, 'email' | 'customer_email'>,
  userEmail: string | null | undefined
): boolean {
  const user = normalizeEmail(userEmail);
  if (!user) return false;
  const orderEmail = normalizeEmail(order.email) ?? normalizeEmail(order.customer_email);
  return orderEmail === user;
}

export type AuthorizeIyzicoInitializeInput = {
  order: OrderPaymentAccessOrder;
  paymentAccessToken?: string | null;
  admin: AuthenticatedAdmin | null;
  userEmail: string | null | undefined;
};

export type AuthorizeIyzicoInitializeResult =
  | { allowed: true; reason: 'admin' | 'payment_token' | 'owner_email' }
  | { allowed: false; httpStatus: 403 | 400; error: string };

export function authorizeIyzicoPaymentInitialize(
  input: AuthorizeIyzicoInitializeInput
): AuthorizeIyzicoInitializeResult {
  const { order, paymentAccessToken, admin, userEmail } = input;

  if (order.payment_method !== 'iyzico') {
    return {
      allowed: false,
      httpStatus: 400,
      error: 'Bu sipariş online ödeme için uygun değil.',
    };
  }

  const status = String(order.status ?? '');
  if (!PAYABLE_IYZICO_STATUSES.has(status)) {
    return {
      allowed: false,
      httpStatus: 400,
      error: 'Bu sipariş için ödeme başlatılamaz.',
    };
  }

  if (admin) {
    return { allowed: true, reason: 'admin' };
  }

  if (verifyOrderPaymentAccessToken(order.id, order.created_at, paymentAccessToken)) {
    return { allowed: true, reason: 'payment_token' };
  }

  if (orderEmailMatchesUser(order, userEmail)) {
    return { allowed: true, reason: 'owner_email' };
  }

  return {
    allowed: false,
    httpStatus: 403,
    error: 'Bu sipariş için ödeme yetkiniz yok.',
  };
}