import { createHmac, timingSafeEqual } from 'node:crypto';

export type OrderAccessTokenPurpose = 'payment' | 'view';

/** Ödeme başlatma — bekleyen iyzico siparişi penceresi. */
export const ORDER_PAYMENT_ACCESS_TTL_SEC = 48 * 60 * 60;
/** Teşekkür / sipariş özeti görüntüleme — ödeme yetkisi vermez. */
export const ORDER_VIEW_ACCESS_TTL_SEC = 4 * 60 * 60;

const TOKEN_VERSION = 'v2';

function getSecretForPurpose(purpose: OrderAccessTokenPurpose): string {
  if (purpose === 'payment') {
    const payment = process.env.ORDER_PAYMENT_ACCESS_SECRET?.trim();
    if (payment) return payment;
    const fallback = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    if (fallback) return fallback;
    return 'dev-order-payment-access-secret';
  }
  const view = process.env.ORDER_VIEW_ACCESS_SECRET?.trim();
  if (view) return view;
  const payment = process.env.ORDER_PAYMENT_ACCESS_SECRET?.trim();
  if (payment) return `${payment}:order-view`;
  return 'dev-order-view-access-secret';
}

function signPayload(payload: string, purpose: OrderAccessTokenPurpose): string {
  return createHmac('sha256', getSecretForPurpose(purpose))
    .update(payload)
    .digest('base64url');
}

function buildPayload(
  purpose: OrderAccessTokenPurpose,
  orderId: string,
  createdAt: string,
  expUnix: number
): string {
  return [TOKEN_VERSION, purpose, orderId, createdAt, String(expUnix)].join('|');
}

function parseToken(token: string): {
  purpose: OrderAccessTokenPurpose;
  orderId: string;
  createdAt: string;
  expUnix: number;
  sig: string;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  let payload: string;
  try {
    payload = Buffer.from(payloadB64, 'base64url').toString('utf8');
  } catch {
    return null;
  }
  const segs = payload.split('|');
  if (segs.length !== 5 || segs[0] !== TOKEN_VERSION) return null;
  const purpose = segs[1];
  if (purpose !== 'payment' && purpose !== 'view') return null;
  const expUnix = Number(segs[4]);
  if (!Number.isFinite(expUnix)) return null;
  return {
    purpose,
    orderId: segs[2],
    createdAt: segs[3],
    expUnix,
    sig,
  };
}

export function createOrderAccessToken(
  purpose: OrderAccessTokenPurpose,
  orderId: string,
  createdAt: string,
  nowUnix = Math.floor(Date.now() / 1000)
): string {
  const ttl =
    purpose === 'payment' ? ORDER_PAYMENT_ACCESS_TTL_SEC : ORDER_VIEW_ACCESS_TTL_SEC;
  const expUnix = nowUnix + ttl;
  const payload = buildPayload(purpose, orderId, createdAt, expUnix);
  const signature = signPayload(payload, purpose);
  const payloadB64 = Buffer.from(payload, 'utf8').toString('base64url');
  return `${payloadB64}.${signature}`;
}

export function verifyOrderAccessToken(
  expectedPurpose: OrderAccessTokenPurpose,
  orderId: string,
  createdAt: string,
  token: string | null | undefined,
  nowUnix = Math.floor(Date.now() / 1000)
): boolean {
  if (!token || typeof token !== 'string' || !orderId || !createdAt) return false;
  const parsed = parseToken(token);
  if (!parsed) return false;
  if (parsed.purpose !== expectedPurpose) return false;
  if (parsed.orderId !== orderId || parsed.createdAt !== createdAt) return false;
  if (parsed.expUnix < nowUnix) return false;
  const payload = buildPayload(
    parsed.purpose,
    parsed.orderId,
    parsed.createdAt,
    parsed.expUnix
  );
  const expectedSig = signPayload(payload, parsed.purpose);
  try {
    const a = Buffer.from(expectedSig);
    const b = Buffer.from(parsed.sig);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function createOrderPaymentAccessToken(
  orderId: string,
  createdAt: string,
  nowUnix?: number
): string {
  return createOrderAccessToken('payment', orderId, createdAt, nowUnix);
}

export function createOrderViewAccessToken(
  orderId: string,
  createdAt: string,
  nowUnix?: number
): string {
  return createOrderAccessToken('view', orderId, createdAt, nowUnix);
}

/** Deploy öncesi üretim formatı: yalnızca HMAC digest (v2 payload yok). */
function verifyLegacyPaymentAccessToken(
  orderId: string,
  createdAt: string,
  token: string
): boolean {
  if (token.includes('.')) return false;
  const payload = `${orderId}.${createdAt}`;
  const expected = createHmac('sha256', getSecretForPurpose('payment'))
    .update(payload)
    .digest('base64url');
  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(token);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function verifyOrderPaymentAccessToken(
  orderId: string,
  createdAt: string,
  token: string | null | undefined,
  nowUnix?: number
): boolean {
  if (!token || typeof token !== 'string') return false;
  if (verifyOrderAccessToken('payment', orderId, createdAt, token, nowUnix)) {
    return true;
  }
  return verifyLegacyPaymentAccessToken(orderId, createdAt, token);
}

export function verifyOrderViewAccessToken(
  orderId: string,
  createdAt: string,
  token: string | null | undefined,
  nowUnix?: number
): boolean {
  return verifyOrderAccessToken('view', orderId, createdAt, token, nowUnix);
}