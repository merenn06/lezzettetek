'use client';

import Link from 'next/link';
import { useCallback } from 'react';
import type { Product } from '@/types/product';
import RetailProductCard from '@/components/urunlerimiz/RetailProductCard';
import { useCart } from '@/contexts/CartContext';
import { useFlyToCart } from '@/contexts/FlyToCartContext';

type HomeFeaturedProductsProps = {
  products: Product[];
};

export default function HomeFeaturedProducts({ products }: HomeFeaturedProductsProps) {
  const { addItem } = useCart();
  const { triggerAnimation } = useFlyToCart();

  const formatPrice = useCallback(
    (n: number) =>
      n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    []
  );

  const onAddToCart = useCallback(
    (product: Product, e: React.MouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      if (product.stock <= 0) return;
      const buttonRect = e.currentTarget.getBoundingClientRect();
      try {
        triggerAnimation(
          buttonRect.left + buttonRect.width / 2,
          buttonRect.top + buttonRect.height / 2
        );
      } catch {
        /* ignore */
      }
      addItem(product);
    },
    [addItem, triggerAnimation]
  );

  if (products.length === 0) return null;

  return (
    <section aria-labelledby="home-featured-heading" className="py-8 md:py-10">
      <div className="mb-5 flex items-end justify-between gap-4 md:mb-6">
        <h2
          id="home-featured-heading"
          className="font-playfair text-xl font-semibold text-[#242424] md:text-2xl"
        >
          Öne Çıkan Lezzetler
        </h2>
        <Link
          href="/urunlerimiz"
          className="shrink-0 text-sm font-semibold text-[#35452E] underline decoration-[#35452E]/30 underline-offset-2"
        >
          Tüm Ürünleri Gör
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-y-10 xl:grid-cols-4">
        {products.map((product) => (
          <RetailProductCard
            key={product.id}
            product={product}
            formatPrice={formatPrice}
            onAddToCart={onAddToCart}
          />
        ))}
      </div>
    </section>
  );
}