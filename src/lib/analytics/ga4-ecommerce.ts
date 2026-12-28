import { getGtag } from '@/lib/analytics/gtag';
import type { GtagFn } from '@/lib/analytics/gtag';

export type Ga4ItemParam = {
  item_id: string;
  item_name: string;
  price: number;
  quantity: number;
  item_category?: string;
};

export function sendGa4ViewItem(
  gtag: GtagFn,
  params: {
    itemId: string;
    itemName: string;
    price: number;
    currency?: 'TRY';
  }
): void {
  gtag('event', 'view_item', {
    currency: params.currency ?? 'TRY',
    value: params.price,
    items: [
      {
        item_id: params.itemId,
        item_name: params.itemName,
        price: params.price,
        quantity: 1,
      },
    ],
  });
}

export function sendGa4AddToCart(
  gtag: GtagFn,
  params: {
    itemId: string;
    itemName: string;
    price: number;
    quantity: number;
    itemCategory?: string;
    currency?: 'TRY';
  }
): void {
  const lineValue = params.price * params.quantity;
  gtag('event', 'add_to_cart', {
    currency: params.currency ?? 'TRY',
    value: lineValue,
    items: [
      {
        item_id: params.itemId,
        item_name: params.itemName,
        price: params.price,
        quantity: params.quantity,
        ...(params.itemCategory ? { item_category: params.itemCategory } : {}),
      },
    ],
  });
}

export function sendGa4BeginCheckout(
  gtag: GtagFn,
  params: {
    value: number;
    items: Ga4ItemParam[];
    currency?: 'TRY';
  }
): void {
  if (params.value <= 0 || params.items.length === 0) return;
  gtag('event', 'begin_checkout', {
    currency: params.currency ?? 'TRY',
    value: params.value,
    items: params.items,
  });
}

/** gtag yoksa sessizce atla — çerez/consent bloklayabilir. */
export function tryGa4(
  fn: (gtag: GtagFn) => void
): void {
  if (typeof window === 'undefined') return;
  const gtag = getGtag();
  if (!gtag) return;
  fn(gtag);
}