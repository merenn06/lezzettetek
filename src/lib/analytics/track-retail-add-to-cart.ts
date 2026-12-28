import { sendGa4AddToCart, tryGa4 } from '@/lib/analytics/ga4-ecommerce';
import { isMarketProduct, MARKET_SALES_CHANNEL } from '@/lib/manav/market-product';
import { META_EVENT_NAMES } from '@/lib/meta/constants';
import { buildMetaEventId } from '@/lib/meta/eventId';
import { trackBrowserEvent } from '@/lib/meta/track-browser-event';

type TrackedProduct = {
  id: string;
  name: string;
  price: number;
  sales_channel?: string | null;
};

/** Sepete Ekle ve Hemen Al aynı AddToCart yükünü kullanır. Çağrı başına bir kez çalışır. */
export function trackRetailAddToCart(product: TrackedProduct, quantity: number): void {
  if (!product?.id || !product?.name || typeof product.price !== 'number') return;
  const quantityAdded = Math.max(1, Math.floor(quantity) || 1);
  const category = isMarketProduct(product) ? MARKET_SALES_CHANNEL : undefined;
  const eventId = buildMetaEventId(
    META_EVENT_NAMES.ADD_TO_CART,
    `${product.id}_${Date.now()}`
  );
  trackBrowserEvent(META_EVENT_NAMES.ADD_TO_CART, eventId, {
    content_ids: [product.id],
    content_name: product.name,
    content_type: 'product',
    value: product.price * quantityAdded,
    currency: 'TRY',
    ...(category ? { content_category: category } : {}),
  });
  tryGa4((gtag) => {
    sendGa4AddToCart(gtag, {
      itemId: product.id,
      itemName: product.name,
      price: product.price,
      quantity: quantityAdded,
      itemCategory: category,
    });
  });
}
