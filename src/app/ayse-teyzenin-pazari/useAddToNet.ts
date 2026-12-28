'use client';

import { useCallback } from 'react';
import type { MouseEvent } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useFlyToCart } from '@/contexts/FlyToCartContext';
import type { Product } from '@/types/product';

/** Ürünü mevcut sepete ekler ve düğmeden sepet simgesine uçurur. */
export function useAddToNet() {
  const { addItem } = useCart();
  const { triggerAnimation } = useFlyToCart();

  return useCallback(
    (product: Product, event: MouseEvent<HTMLButtonElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        triggerAnimation(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
      addItem(product, 1);
    },
    [addItem, triggerAnimation]
  );
}
