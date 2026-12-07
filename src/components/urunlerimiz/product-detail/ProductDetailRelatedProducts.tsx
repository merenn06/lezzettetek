'use client';

import type { Product } from '@/types/product';
import RetailProductCard from '@/components/urunlerimiz/RetailProductCard';
import { useCart } from '@/contexts/CartContext';
import { useFlyToCart } from '@/contexts/FlyToCartContext';

type ProductDetailRelatedProductsProps = {
  products: Product[];
};

export default function ProductDetailRelatedProducts({ products }: ProductDetailRelatedProductsProps) {
  const { addItem } = useCart();
  const { triggerAnimation } = useFlyToCart();

  if (!products.length) return null;

  const formatPrice = (price: number) =>
    price.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const handleAddToCart = (product: Product, e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const buttonRect = e.currentTarget.getBoundingClientRect();
    try {
      triggerAnimation(buttonRect.left + buttonRect.width / 2, buttonRect.top + buttonRect.height / 2);
    } catch {
      /* animation optional */
    }
    addItem(product);
  };

  return (
    <section className="mt-14 border-t border-[#E8E2D8]/60 pt-10 md:mt-16" aria-labelledby="related-products-heading">
      <h2
        id="related-products-heading"
        className="font-playfair text-2xl font-semibold text-[#242424] md:text-[1.75rem]"
      >
        Bunları da Beğenebilirsiniz
      </h2>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 md:grid-cols-4 md:gap-y-12">
        {products.map((product) => (
          <li key={product.id}>
            <RetailProductCard
              product={product}
              formatPrice={formatPrice}
              onAddToCart={handleAddToCart}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}