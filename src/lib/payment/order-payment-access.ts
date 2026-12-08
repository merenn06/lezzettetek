import type { AuthenticatedAdmin } from '@/lib/auth/require-admin';
import {
  createOrderPaymentAccessToken,
  verifyOrderPaymentAccessToken,
} from '@/lib/orders/order-access-token';

export { createOrderPaymentAccessToken, verifyOrderPaymentAccessToken };

const PAYABLE_IYZICO_STATUSES = new Set(['pending_payment', 'payment_failed']);

export type OrderPaymentAccessOrder = {
  id: string;
  created_at: string;
  payment_method?: string | null;
  status?: string | null;
  user_id?: string | null;
};

export type AuthorizeIyzicoInitializeInput = {
  order: OrderPaymentAccessOrder;
  paymentAccessToken?: string | null;
  admin: AuthenticatedAdmin | null;
  userId: string | null | undefined;
};

export type AuthorizeIyzicoInitializeResult =
  | { allowed: true; reason: 'admin' | 'payment_token' | 'owner_user_id' }
  | { allowed: false; httpStatus: 403 | 400; error: string };

export function authorizeIyzicoPaymentInitialize(
  input: AuthorizeIyzicoInitializeInput
): AuthorizeIyzicoInitializeResult {
  const { order, paymentAccessToken, admin, userId } = input;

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

  const ownerId = order.user_id?.trim();
  if (userId && ownerId && ownerId === userId) {
    return { allowed: true, reason: 'owner_user_id' };
  }

  return {
    allowed: false,
    httpStatus: 403,
    error: 'Bu sipariş için ödeme yetkiniz yok.',
  };
}