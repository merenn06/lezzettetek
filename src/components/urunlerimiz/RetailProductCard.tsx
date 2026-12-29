'use client';

import Link from 'next/link';
import type { Product } from '@/types/product';
import { getProductPromoBadge } from '@/lib/products/product-promo-badge';
import { getRetailUnitPrice } from '@/lib/products/retail-unit-price';
import { isSingleJarProduct } from '@/lib/cart/minimum-jars';
import { useFreeShippingPromoActive } from '@/contexts/FreeShippingPromoContext';
import { FREE_SHIPPING_PROMO_SINGLE_JAR_HINT } from '@/lib/shipping/free-shipping-promo';
import FreeShippingPromoBadge from '@/components/urunlerimiz/FreeShippingPromoBadge';
import ProductImageSlider from '@/components/ProductImageSlider';
import PromoSeal, { productHasPromoSeal } from '@/components/urunlerimiz/PromoSeal';
import BuyNowButton from '@/components/cart/BuyNowButton';
import { useBuyNow } from '@/hooks/useBuyNow';

type RetailProductCardProps =
  | {
      variant?: 'retail';
      product: Product;
      formatPrice: (price: number) => string;
      onAddToCart: (product: Product, event: React.MouseEvent<HTMLButtonElement>) => void;
      priority?: boolean;
    }
  | {
      variant: 'wholesale';
      product: Product;
      onWholesaleQuote: () => void;
      priority?: boolean;
    };

export default function RetailProductCard(props: RetailProductCardProps) {
  const { product } = props;
  const isWholesale = props.variant === 'wholesale';
  const { buyNow, pendingProductId } = useBuyNow();
  const promoActive = useFreeShippingPromoActive();

  const promoBadge = !isWholesale ? getProductPromoBadge(product) : null;
  const promoSeal = !isWholesale && productHasPromoSeal(product);
  const unitPrice = !isWholesale ? getRetailUnitPrice(product) : null;
  const hasPrice = !isWholesale && typeof product.price === 'number';
  const compareAt =
    !isWholesale && typeof product.compare_at_price === 'number' ? product.compare_at_price : null;
  const hasDiscount = hasPrice && compareAt != null && compareAt > product.price;
  const detailHref = isWholesale ? `/toptan/${product.slug}` : `/urunlerimiz/${product.slug}`;

  return (
    <article className="group flex h-full flex-col bg-white">
      <div className="relative aspect-square w-full overflow-hidden bg-white">
        <Link
          href={detailHref}
          className="absolute inset-0 flex items-center justify-center p-2 md:p-3"
        >
          {promoSeal && <PromoSeal />}
          {promoBadge && (
            <span className="absolute left-0 top-2 z-10 rounded-r-full bg-[#B59A62] px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white md:text-[11px]">
              {promoBadge.label}
            </span>
          )}
          {product.image_url || product.image_url_2 ? (
            <ProductImageSlider
              images={[product.image_url, product.image_url_2]}
              alt={product.name}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="h-full w-full"
              imageClassName="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
              priority={props.priority === true}
            />
          ) : (
            <span className="text-sm text-[#242424]/35">Görsel yok</span>
          )}
        </Link>
      </div>

      <div className="flex min-h-0 flex-1 flex-col pt-3 pb-1 md:pt-4">
        {hasPrice && !isWholesale && (
          <div className="flex flex-col">
            {hasDiscount && (
              <p className="retail-amount-compare text-sm leading-none md:text-base">
                {props.formatPrice(compareAt!)} ₺
              </p>
            )}
            <p className={`retail-amount text-xl tracking-tight md:text-2xl ${hasDiscount ? 'mt-1' : ''}`}>
              {props.formatPrice(product.price)} ₺
            </p>
            {unitPrice && (
              <p className="retail-amount mt-0.5 w-full text-[13px] leading-snug md:text-sm">
                {unitPrice.label}: {props.formatPrice(unitPrice.amount)} TL
              </p>
            )}
            <FreeShippingPromoBadge product={product} className="mt-1.5" />
          </div>
        )}
        {!isWholesale && promoActive && isSingleJarProduct(product) && (
          <p className="mt-1.5 text-[13px] font-medium leading-snug text-[#35452E] md:text-sm">
            {FREE_SHIPPING_PROMO_SINGLE_JAR_HINT}
          </p>
        )}
        <Link
          href={detailHref}
          className={`block min-h-[3.6rem] flex-1 ${hasPrice ? 'mt-1.5' : 'mt-1.5 md:mt-0'}`}
        >
          <h3 className="retail-product-name line-clamp-3 text-base leading-snug transition-colors group-hover:text-[#35452E]">
            {product.name}
          </h3>
          {unitPrice?.pieceCountLabel && (
            <p className="mt-0.5 text-[13px] font-medium text-[#242424]/75 md:text-sm">
              {unitPrice.pieceCountLabel}
            </p>
          )}
        </Link>

        {isWholesale ? (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              props.onWholesaleQuote();
            }}
            className="mt-3 flex w-full min-h-[44px] items-center justify-center rounded-lg bg-[#35452E] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2a3724] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2"
          >
            Toptan Teklif Al
          </button>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
          <BuyNowButton
              disabled={Math.floor(Number(product.stock) || 0) <= 0}
              pending={pendingProductId === product.id}
              onClick={() => buyNow(product, 1)}
            />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              props.onAddToCart(product, e);
            }}
            className="btn-retail-add flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2"
            aria-label={`${product.name} sepete ekle`}
          >
            <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            Sepete Ekle
          </button>
          </div>
        )}
      </div>
    </article>
  );
}