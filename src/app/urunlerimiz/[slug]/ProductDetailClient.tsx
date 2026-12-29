'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { Product } from '@/types/product';
import { useCart } from '@/contexts/CartContext';
import { useFlyToCart } from '@/contexts/FlyToCartContext';
import ProductReviews from '@/components/ProductReviews';
import { useMetaViewContent } from '@/hooks/useMetaViewContent';
import { getProductPromoBadge } from '@/lib/products/product-promo-badge';
import { getRetailProductOrigin, getRetailUnitPrice } from '@/lib/products/retail-unit-price';
import { isSingleJarProduct } from '@/lib/cart/minimum-jars';
import { useFreeShippingPromoActive } from '@/contexts/FreeShippingPromoContext';
import { FREE_SHIPPING_PROMO_SINGLE_JAR_HINT } from '@/lib/shipping/free-shipping-promo';
import FreeShippingPromoBadge from '@/components/urunlerimiz/FreeShippingPromoBadge';
import { productHasPromoSeal } from '@/components/urunlerimiz/PromoSeal';
import { parseProductDescriptionSections } from '@/lib/products/parse-product-description-sections';
import ProductWhatsappInquiry from '@/components/whatsapp/ProductWhatsappInquiry';
import ProductDetailGallery from '@/components/urunlerimiz/product-detail/ProductDetailGallery';
import ProductDetailOnlinePaymentAdvantage from '@/components/urunlerimiz/product-detail/ProductDetailOnlinePaymentAdvantage';
import ProductDetailTrustInfo from '@/components/urunlerimiz/product-detail/ProductDetailTrustInfo';
import ProductDetailInfoAccordion from '@/components/urunlerimiz/product-detail/ProductDetailInfoAccordion';
import ProductDetailRelatedProducts from '@/components/urunlerimiz/product-detail/ProductDetailRelatedProducts';
import BuyNowButton from '@/components/cart/BuyNowButton';
import { useBuyNow } from '@/hooks/useBuyNow';

type ProductDetailClientProps = {
  product: Product;
  relatedProducts: Product[];
};

export default function ProductDetailClient({ product, relatedProducts }: ProductDetailClientProps) {
  const { addItem } = useCart();
  const { buyNow, pendingProductId } = useBuyNow();
  const { triggerAnimation } = useFlyToCart();
  const promoActive = useFreeShippingPromoActive();
  const [quantity, setQuantity] = useState(1);

  useMetaViewContent(
    product?.id && product?.name && typeof product.price === 'number'
      ? {
          productId: product.id,
          productName: product.name,
          price: product.price,
        }
      : null
  );

  const stock = Math.max(0, Math.floor(Number(product.stock) || 0));
  const inStock = stock > 0;

  const formatPrice = useCallback(
    (price: number) =>
      price.toLocaleString('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
    []
  );

  const hasPrice = typeof product.price === 'number';
  const compareAt = typeof product.compare_at_price === 'number' ? product.compare_at_price : null;
  const hasDiscount = hasPrice && compareAt != null && compareAt > product.price;
  const promoBadge = getProductPromoBadge(product);
  const unitPrice = getRetailUnitPrice(product);
  const originLabel = getRetailProductOrigin(product);

  const lineSubtotal = hasPrice ? product.price * quantity : 0;

  const descriptionSections = useMemo(
    () => parseProductDescriptionSections(product.description),
    [product.description]
  );

  const categoryName = product.category?.name?.trim() || null;
  const categorySlug = product.category?.slug?.trim() || null;

  const maxQuantity = inStock ? stock : 1;
  const clampQty = useCallback(
    (next: number) => Math.min(Math.max(1, Math.floor(next)), maxQuantity),
    [maxQuantity]
  );

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock) return;

    const buttonRect = e.currentTarget.getBoundingClientRect();
    try {
      triggerAnimation(buttonRect.left + buttonRect.width / 2, buttonRect.top + buttonRect.height / 2);
    } catch {
      /* optional */
    }

    addItem(product, quantity);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-white">
      <div className="mx-auto w-full min-w-0 max-w-[1280px] px-4 pb-14 pt-6 md:px-6 md:pb-16 md:pt-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-sm text-[#242424] md:mb-6">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 break-words leading-relaxed">
            <li>
              <Link href="/" className="hover:text-[#35452E] transition-colors">
                Ana Sayfa
              </Link>
            </li>
            <li aria-hidden className="text-[#242424]/40">
              /
            </li>
            <li>
              <Link href="/urunlerimiz" className="hover:text-[#35452E] transition-colors">
                Ürünlerimiz
              </Link>
            </li>
            {categoryName && categorySlug && (
              <>
                <li aria-hidden className="text-[#242424]/40">
                  /
                </li>
                <li>
                  <Link
                    href={`/urunlerimiz?kategori=${encodeURIComponent(categorySlug)}`}
                    className="hover:text-[#35452E] transition-colors"
                  >
                    {categoryName}
                  </Link>
                </li>
              </>
            )}
            <li aria-hidden className="text-[#242424]/40">
              /
            </li>
            <li className="max-w-full break-words font-medium text-[#35452E]" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:gap-12">
          <ProductDetailGallery
            images={[product.image_url, product.image_url_2]}
            alt={product.name}
            showPromoSeal={productHasPromoSeal(product)}
          />

          <div className="flex min-w-0 flex-col lg:pt-0">
            {categoryName && (
              <p className="text-sm font-semibold uppercase tracking-wide text-[#35452E]">{categoryName}</p>
            )}

            <h1 className="retail-product-name font-playfair mt-1 text-[1.625rem] leading-tight md:text-[2.125rem] lg:text-4xl">
              {product.name}
            </h1>

            {unitPrice?.pieceCountLabel && (
              <p className="mt-1 text-base font-medium text-[#242424]/75">
                {unitPrice.pieceCountLabel}
              </p>
            )}

            {originLabel && (
              <p className="mt-2 text-base text-[#242424]/85">Menşei: {originLabel}</p>
            )}

            {promoBadge && (
              <p className="mt-3">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide text-white md:text-[13px] ${
                    promoBadge.label === '4 AL 3 ÖDE' ? 'bg-[#B59A62]' : 'bg-[#35452E]'
                  }`}
                >
                  {promoBadge.label}
                </span>
              </p>
            )}

            {hasPrice && (
              <div className="mt-4">
                {hasDiscount && (
                  <p className="retail-amount-compare text-lg leading-none md:text-xl">
                    {formatPrice(compareAt!)} ₺
                  </p>
                )}
                <p className={`retail-amount text-3xl tracking-tight md:text-4xl ${hasDiscount ? 'mt-1' : ''}`}>
                  {formatPrice(product.price)} ₺
                </p>
                {unitPrice && (
                  <p className="retail-amount text-base md:text-lg">
                    {unitPrice.label}: {formatPrice(unitPrice.amount)} TL
                  </p>
                )}
                <FreeShippingPromoBadge product={product} className="mt-2" />
                {promoActive && isSingleJarProduct(product) && (
                  <p className="mt-2 text-sm font-medium leading-snug text-[#35452E] md:text-base">
                    {FREE_SHIPPING_PROMO_SINGLE_JAR_HINT}
                  </p>
                )}
              </div>
            )}

            <ProductDetailOnlinePaymentAdvantage lineSubtotal={lineSubtotal} className="mt-5" />

            <div className="mt-6 space-y-4">
              {!inStock && (
                <p className="rounded-lg bg-[#F7F3E8] px-4 py-3 text-base font-medium text-[#242424]">
                  Bu ürün şu an stokta yok.
                </p>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                <div
                  className="flex h-12 min-h-[48px] items-center justify-between rounded-lg border border-[#E8E2D8] bg-white sm:w-[140px]"
                  aria-label="Adet"
                >
                  <button
                    type="button"
                    disabled={!inStock || quantity <= 1}
                    onClick={() => setQuantity((q) => clampQty(q - 1))}
                    className="inline-flex h-12 w-12 items-center justify-center text-[#35452E] transition-colors hover:bg-[#F7F3E8] disabled:opacity-40"
                    aria-label="Adedi azalt"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <span className="min-w-[2rem] text-center text-lg font-semibold text-[#242424]">{quantity}</span>
                  <button
                    type="button"
                    disabled={!inStock || quantity >= stock}
                    onClick={() => setQuantity((q) => clampQty(q + 1))}
                    className="inline-flex h-12 w-12 items-center justify-center text-[#35452E] transition-colors hover:bg-[#F7F3E8] disabled:opacity-40"
                    aria-label="Adedi artır"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-3">
                <BuyNowButton
                    size="detail"
                    disabled={!inStock}
                    pending={pendingProductId === product.id}
                    onClick={() => buyNow(product, quantity)}
                  />
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!inStock}
                  className="btn-retail-add flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg px-5 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2"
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
              </div>

              <ProductDetailTrustInfo />

              <ProductWhatsappInquiry productName={product.name} />
            </div>
          </div>
        </div>

        <ProductDetailInfoAccordion
          sections={descriptionSections}
          extraContent={product.content}
          preserveLineBreaks={product.slug?.trim() === '9-kavanoz-lezzet-paketi'}
        />

        <ProductDetailRelatedProducts products={relatedProducts} />

        {product.id && (
          <div className="mt-14 md:mt-16">
            <ProductReviews productId={product.id} />
          </div>
        )}
      </div>
    </div>
  );
}