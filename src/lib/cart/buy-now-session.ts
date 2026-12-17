import type { Product } from '@/types/product';

export const BUY_NOW_STORAGE_KEY = 'tek-lezzet-buy-now-v1';
export const BUY_NOW_QUERY = 'hemenAl';
export const BUY_NOW_CHECKOUT_HREF = '/checkout?hemenAl=1';
const BUY_NOW_MAX_AGE_MS = 30 * 60 * 1000;
const BUY_NOW_DEDUPE_MS = 1200;

export type BuyNowSession = {
  product: Product;
  quantity: number;
  createdAt: number;
};

let lastBuyNowClickAt = 0;

/** Çift tıklamada ikinci Hemen Al kaydını yutar. Sepete yazmaz. */
export function claimBuyNowClick(now = Date.now()): boolean {
  if (now - lastBuyNowClickAt < BUY_NOW_DEDUPE_MS) return false;
  lastBuyNowClickAt = now;
  return true;
}

/** @internal */
export function resetBuyNowClickGuard(): void {
  lastBuyNowClickAt = 0;
}

function isBuyNowProduct(value: unknown): value is Product {
  if (!value || typeof value !== 'object') return false;
  const product = value as Product;
  return (
    typeof product.id === 'string' &&
    product.id.length > 0 &&
    typeof product.name === 'string' &&
    product.name.length > 0 &&
    typeof product.price === 'number' &&
    Number.isFinite(product.price) &&
    typeof product.stock === 'number' &&
    Number.isFinite(product.stock) &&
    product.stock > 0
  );
}

export function parseBuyNowPayload(raw: string | null, now = Date.now()): BuyNowSession | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const record = parsed as Partial<BuyNowSession>;
    if (!isBuyNowProduct(record.product)) return null;
    if (typeof record.createdAt !== 'number' || !Number.isFinite(record.createdAt)) return null;
    if (now - record.createdAt > BUY_NOW_MAX_AGE_MS) return null;
    const requested = Math.floor(Number(record.quantity));
    if (!Number.isFinite(requested) || requested < 1) return null;
    const quantity = Math.min(requested, Math.floor(record.product.stock));
    if (quantity < 1) return null;
    return {
      product: record.product,
      quantity,
      createdAt: record.createdAt,
    };
  } catch {
    return null;
  }
}

export function writeBuyNowSession(product: Product, quantity: number): void {
  if (typeof window === 'undefined') return;
  const stockCap = Math.max(0, Math.floor(Number(product.stock) || 0));
  const safeQty = Math.min(Math.max(1, Math.floor(quantity) || 1), stockCap);
  if (safeQty < 1) return;
  const payload: BuyNowSession = {
    product,
    quantity: safeQty,
    createdAt: Date.now(),
  };
  window.sessionStorage.setItem(BUY_NOW_STORAGE_KEY, JSON.stringify(payload));
}

export function readBuyNowSession(now = Date.now()): BuyNowSession | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseBuyNowPayload(window.sessionStorage.getItem(BUY_NOW_STORAGE_KEY), now);
  } catch {
    return null;
  }
}

export function clearBuyNowSession(): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
}
