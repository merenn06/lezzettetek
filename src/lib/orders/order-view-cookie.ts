import { ORDER_VIEW_ACCESS_TTL_SEC } from '@/lib/orders/order-access-token';

/** HttpOnly cookie — teşekkür sayfası sipariş özeti (ödeme yetkisi değil). */
export const ORDER_VIEW_COOKIE_NAME = 'tek-lezzet-order-view';

export function buildOrderViewCookieValue(orderId: string, viewToken: string): string {
  return `${orderId}.${viewToken}`;
}

export function parseOrderViewCookieValue(
  raw: string | undefined | null
): { orderId: string; viewToken: string } | null {
  if (!raw || typeof raw !== 'string') return null;
  const dot = raw.indexOf('.');
  if (dot <= 0 || dot >= raw.length - 1) return null;
  const orderId = raw.slice(0, dot).trim();
  const viewToken = raw.slice(dot + 1).trim();
  if (!orderId || !viewToken) return null;
  return { orderId, viewToken };
}

export function orderViewCookieOptions(secure: boolean): {
  httpOnly: true;
  secure: boolean;
  sameSite: 'lax';
  path: string;
  maxAge: number;
} {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
    maxAge: ORDER_VIEW_ACCESS_TTL_SEC,
  };
}