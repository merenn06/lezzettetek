'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useCart } from '@/contexts/CartContext';
import { useFreeShippingPromoActive } from '@/contexts/FreeShippingPromoContext';
import { useFlyToCart } from '@/contexts/FlyToCartContext';
import type { Product } from '@/types/product';
import {
  pickCartUpsellProducts,
  productUnlocksFreeShipping,
} from '@/lib/cart/suggest-upsell-products';
import {
  isFreeShippingEligible,
  remainingForFreeShipping,
} from '@/lib/shipping';
import CartRecommendationCard from '@/components/cart/CartRecommendationCard';

type CartUpsellSuggestionsProps = {
  eligibleProductSubtotal: number;
  compact?: boolean;
  miniCart?: boolean;
  /** Sepet sayfası: kompakt öneri kartları (max 4) */
  cartPage?: boolean;
};

export default function CartUpsellSuggestions({
  eligibleProductSubtotal,
  compact = false,
  miniCart = false,
  cartPage = false,
}: CartUpsellSuggestionsProps) {
  const { items, addItem } = useCart();
  const { triggerAnimation } = useFlyToCart();
  const promoActive = useFreeShippingPromoActive();
  const [catalog, setCatalog] = useState<Product[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/products', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data?.products) ? (data.products as Product[]) : [];
        if (!cancelled) setCatalog(list);
      } catch {
        /* sessiz — öneri alanı opsiyonel */
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const suggestions = useMemo(() => {
    const remaining = remainingForFreeShipping(eligibleProductSubtotal);
    const freeAlready = promoActive || isFreeShippingEligible(eligibleProductSubtotal);
    const cartCategoryIds = items
      .map((i) => i.product.category_id)
      .filter((id): id is string => Boolean(id));

    return pickCartUpsellProducts({
      catalog,
      cartProductIds: items.map((i) => i.product.id),
      cartProducts: items.map((i) => i.product),
      remainingForFreeShipping: remaining,
      freeShippingAlready: freeAlready,
      cartCategoryIds,
      max: cartPage ? 4 : undefined,
    });
  }, [catalog, items, eligibleProductSubtotal, cartPage, promoActive]);

  // Kampanyada kargo tutara değil kavanoz sayısına bağlı; tutar eşiği ipucu yanıltır.
  const unlocksFreeShipping = (product: Product) =>
    !promoActive && productUnlocksFreeShipping(eligibleProductSubtotal, product.price);

  if (suggestions.length === 0) return null;

  const formatPrice = (price: number) =>
    price.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  const handleAdd = (product: Product, e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (!cartPage) {
      const rect = e.currentTarget.getBoundingClientRect();
      try {
        triggerAnimation(rect.left + rect.width / 2, rect.top + rect.height / 2);
      } catch {
        /* ignore */
      }
    }
    addItem(product);
  };

  if (cartPage) {
    return (
      <section className="mt-8 border-t border-[#E8E2D8] pt-6 md:mt-8" aria-label="Sepet önerileri">
        <h2 className="font-playfair text-lg font-semibold text-[#242424] md:text-xl">
          Sepetinize Lezzet Katın
        </h2>

        <ul className="mt-4 flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-2 md:overflow-visible md:pb-0 xl:grid-cols-4">
          {suggestions.map((product) => (
            <li key={product.id} className="shrink-0 md:shrink md:min-w-0">
              <CartRecommendationCard
                product={product}
                formatPrice={formatPrice}
                freeShippingHint={unlocksFreeShipping(product)}
                onAdd={() => addItem(product)}
                className="h-full w-full"
              />
            </li>
          ))}
        </ul>
      </section>
    );
  }

  const rowClass = miniCart
    ? 'grid min-w-0 grid-cols-[3rem_1fr_auto] items-center gap-x-3 gap-y-1 py-3 border-b border-[#E8E2D8] last:border-0'
    : 'flex min-w-0 items-center gap-3 rounded-lg border border-[#E8E2D8]/80 bg-[#FAF8F3] p-3';

  return (
    <section
      className={
        miniCart
          ? 'border-t border-[#E8E2D8] pt-4'
          : `rounded-lg border border-[#E8E2D8] bg-white ${compact ? 'p-2.5' : 'p-4'}`
      }
      aria-label="Sepet önerileri"
    >
      <h3
        className={`text-[#242424] ${
          miniCart
            ? 'mb-2 font-playfair text-base font-semibold'
            : `font-semibold ${compact ? 'text-xs mb-2' : 'text-sm mb-3'}`
        }`}
      >
        {miniCart ? 'Sepetinize Yakışacak Lezzetler' : 'Sepetinize Lezzet Katın'}
      </h3>
      <ul className={miniCart ? 'space-y-0' : `grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
        {suggestions.map((product) => (
          <li key={product.id} className={rowClass}>
            <div
              className={`relative shrink-0 overflow-hidden rounded-md bg-white ${
                miniCart ? 'h-12 w-12' : 'h-11 w-11'
              }`}
            >
              {product.image_url ? (
                <Image
                  src={product.image_url}
                  alt=""
                  fill
                  sizes={miniCart ? '48px' : '44px'}
                  className="object-contain p-0.5"
                />
              ) : null}
            </div>
            <div className="min-w-0">
              <p className="retail-product-name text-xs leading-snug">{product.name}</p>
              {unlocksFreeShipping(product) && (
                <p className="mt-0.5 text-[10px] font-semibold leading-snug text-[#35452E]">
                  Bu ürünle kargo bedava!
                </p>
              )}
              <p
                className={`retail-amount mt-0.5 ${miniCart ? 'text-[13px]' : 'text-xs'}`}
              >
                {formatPrice(product.price)} ₺
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => handleAdd(product, e)}
              className={`btn-retail-add shrink-0 rounded-md transition-colors ${
                miniCart ? 'min-h-[36px] self-center px-3 py-2 text-xs' : 'min-h-[32px] px-2.5 py-1.5 text-[11px]'
              }`}
            >
              Ekle
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}