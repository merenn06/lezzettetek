'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import { isSingleJarProduct, MIN_RETAIL_JARS } from '@/lib/cart/minimum-jars';
import { trackRetailAddToCart } from '@/lib/analytics/track-retail-add-to-cart';
import {
  BUY_NOW_CHECKOUT_HREF,
  claimBuyNowClick,
  writeBuyNowSession,
} from '@/lib/cart/buy-now-session';
import type { Product } from '@/types/product';

/**
 * Hazır paket ve taze enginar doğrudan ödemeye gider.
 * Tekli kavanoz, minimum adet sağlanmadan sepete eklenir.
 */
export function useBuyNow() {
  const router = useRouter();
  const { addItem, closeMiniCart } = useCart();
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);

  const buyNow = (product: Product, quantity = 1) => {
    const stockCap = Math.max(0, Math.floor(Number(product.stock) || 0));
    if (stockCap <= 0) return;
    const safeQty = Math.min(Math.max(1, Math.floor(quantity) || 1), stockCap);
    if (!claimBuyNowClick()) return;

    if (isSingleJarProduct(product) && safeQty < MIN_RETAIL_JARS) {
      addItem(product, safeQty);
      return;
    }

    setPendingProductId(product.id);
    closeMiniCart();
    writeBuyNowSession(product, safeQty);
    trackRetailAddToCart(product, safeQty);
    router.push(BUY_NOW_CHECKOUT_HREF);
  };

  return { buyNow, pendingProductId };
}
