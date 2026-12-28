'use client';

import { Truck } from 'lucide-react';
import { useFreeShippingPromoActive } from '@/contexts/FreeShippingPromoContext';
import { isSingleJarProduct } from '@/lib/cart/minimum-jars';
import {
  FREE_SHIPPING_PROMO_BADGE,
  resolveFreeShippingPromoCart,
} from '@/lib/shipping/free-shipping-promo';
import type { Product } from '@/types/product';

type FreeShippingPromoBadgeProps = {
  product: Product;
  className?: string;
};

/** Tekli kavanozda koşul (3 kavanoz) hemen altındaki satırda yazar. */
export default function FreeShippingPromoBadge({
  product,
  className = '',
}: FreeShippingPromoBadgeProps) {
  const promoActive = useFreeShippingPromoActive();
  const qualifiesAlone = resolveFreeShippingPromoCart({
    promoActive,
    lines: [{ product, quantity: 1 }],
  }).applies;

  if (!promoActive || (!qualifiesAlone && !isSingleJarProduct(product))) return null;

  return (
    <p className={className}>
      <span className="inline-flex items-center gap-1 rounded-full bg-[#35452E] px-2 py-0.5 text-[11px] font-semibold leading-snug text-white md:text-xs">
        <Truck className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden />
        {FREE_SHIPPING_PROMO_BADGE}
      </span>
    </p>
  );
}
