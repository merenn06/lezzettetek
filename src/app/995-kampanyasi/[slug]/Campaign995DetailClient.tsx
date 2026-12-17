'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState } from 'react';
import { Home, Lock, Minus, Plus } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useFlyToCart } from '@/contexts/FlyToCartContext';
import { useMetaViewContent } from '@/hooks/useMetaViewContent';
import ProductDetailGallery from '@/components/urunlerimiz/product-detail/ProductDetailGallery';
import ProductWhatsappInquiry from '@/components/whatsapp/ProductWhatsappInquiry';
import {
  campaignPackageTitle,
  formatCampaignPackagePrice,
} from '@/lib/campaign995/package-display-title';
import { resolveCampaign995ImageUrl } from '@/lib/campaign995/resolve-image-url';
import { FREE_SHIPPING_THRESHOLD } from '@/lib/shipping';
import type { Campaign995PackageView } from '@/types/campaign995-package';
import Campaign995RelatedPackages from '../components/Campaign995RelatedPackages';
import BuyNowButton from '@/components/cart/BuyNowButton';
import { useBuyNow } from '@/hooks/useBuyNow';

type Campaign995DetailClientProps = {
  pkg: Campaign995PackageView;
  relatedPackages: Campaign995PackageView[];
};

function isGenericCampaignCopy(text: string): boolean {
  return /995\s*TL\s*kampanya/i.test(text);
}

export default function Campaign995DetailClient({
  pkg,
  relatedPackages,
}: Campaign995DetailClientProps) {
  const { addItem } = useCart();
  const { buyNow, pendingProductId } = useBuyNow();
  const { triggerAnimation } = useFlyToCart();
  const [quantity, setQuantity] = useState(1);

  const cartProduct = pkg.cartProduct;
  const displayTitle = campaignPackageTitle(pkg.quantityLabel, pkg.name);

  useMetaViewContent(
    cartProduct?.id && cartProduct?.name && typeof cartProduct.price === 'number'
      ? {
          productId: cartProduct.id,
          productName: cartProduct.name,
          price: cartProduct.price,
        }
      : null
  );

  const imageSrc = useMemo(
    () =>
      resolveCampaign995ImageUrl(pkg.slug, pkg.image, pkg.cartProduct.image_url || null),
    [pkg.slug, pkg.image, pkg.cartProduct.image_url]
  );

  const stock = Math.max(0, Math.floor(Number(cartProduct.stock) || 0));
  const inStock = stock > 0;
  const packQty = pkg.packQuantity > 0 ? pkg.packQuantity : 1;
  const unitPrice = pkg.price / packQty;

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

    addItem(
      {
        ...cartProduct,
        image_url: cartProduct.image_url || pkg.image || '',
      },
      quantity
    );
  };

  const description = cartProduct.description?.trim() ?? '';
  const showDescription = description.length > 0 && !isGenericCampaignCopy(description);

  const freeShippingThresholdLabel = `${FREE_SHIPPING_THRESHOLD.toLocaleString('tr-TR', {
    maximumFractionDigits: 0,
  })} TL ve üzeri ücretsiz kargo.`;

  const totalJarCount = quantity * packQty;

  return (
    <div className="min-h-screen overflow-x-hidden bg-white">
      <div className="mx-auto w-full min-w-0 max-w-[1280px] px-4 pb-14 pt-6 md:px-6 md:pb-16 md:pt-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-sm text-[#242424] md:mb-6">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 break-words leading-relaxed">
            <li>
              <Link href="/" className="transition-colors hover:text-[#35452E]">
                Ana Sayfa
              </Link>
            </li>
            <li aria-hidden className="text-[#242424]/40">
              /
            </li>
            <li>
              <Link href="/995-kampanyasi" className="transition-colors hover:text-[#35452E]">
                995 TL Kampanyası
              </Link>
            </li>
            <li aria-hidden className="text-[#242424]/40">
              /
            </li>
            <li className="max-w-full break-words font-medium text-[#35452E]" aria-current="page">
              {displayTitle}
            </li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:gap-12">
          <ProductDetailGallery images={[imageSrc]} alt={displayTitle} />

          <div className="flex min-w-0 flex-col">
            <h1 className="retail-product-name font-playfair text-[1.625rem] leading-tight md:text-[2.125rem] lg:text-4xl">
              {displayTitle}
            </h1>

            <div className="mt-4 space-y-1">
              <p className="retail-amount text-3xl tracking-tight md:text-4xl">
                {formatCampaignPackagePrice(pkg.price)} ₺
              </p>
              <p className="text-sm text-[#242424]">
                Adet fiyatı: <span className="retail-amount">{formatCampaignPackagePrice(unitPrice)} TL</span>
              </p>
            </div>

            <div className="mt-5 rounded-lg bg-[#F7F3E8] px-4 py-3 text-sm text-[#242424]">
              <p className="font-semibold text-[#35452E]">2 paket seçin</p>
              <p className="mt-1.5 text-[#242424]/85">Farklı kampanya paketlerini de seçebilirsiniz.</p>
              <p className="mt-1 text-[#242424]/85">{freeShippingThresholdLabel}</p>
            </div>

            <div className="mt-6 space-y-4">
              {!inStock && (
                <p className="rounded-lg bg-[#F7F3E8] px-4 py-3 text-base font-medium text-[#242424]">
                  Bu kampanya paketi şu an stokta yok.
                </p>
              )}

              <div className="space-y-1.5">
                <p className="text-sm font-medium text-[#242424]">Paket adedi</p>
                <p className="text-sm text-[#242424]/75">
                  Toplam {totalJarCount.toLocaleString('tr-TR')} kavanoz
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
                <div
                  className="flex h-12 min-h-[48px] items-center justify-between rounded-lg border border-[#E8E2D8] bg-white sm:w-[140px]"
                  aria-label="Kampanya paketi adedi"
                >
                  <button
                    type="button"
                    disabled={!inStock || quantity <= 1}
                    onClick={() => setQuantity((q) => clampQty(q - 1))}
                    className="inline-flex h-12 w-12 items-center justify-center text-[#35452E] transition-colors hover:bg-[#F7F3E8] disabled:opacity-40"
                    aria-label="Paket adedini azalt"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                  <span className="min-w-[2rem] text-center text-lg font-semibold text-[#242424]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={!inStock || quantity >= stock}
                    onClick={() => setQuantity((q) => clampQty(q + 1))}
                    className="inline-flex h-12 w-12 items-center justify-center text-[#35452E] transition-colors hover:bg-[#F7F3E8] disabled:opacity-40"
                    aria-label="Paket adedini artır"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-3">
                <BuyNowButton
                  size="detail"
                  disabled={!inStock}
                  pending={pendingProductId === cartProduct.id}
                  onClick={() =>
                    buyNow(
                      {
                        ...cartProduct,
                        image_url: cartProduct.image_url || pkg.image || '',
                      },
                      quantity
                    )
                  }
                />
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!inStock}
                  className="btn-retail-add flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg px-5 text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2"
                >
                  <svg
                    className="h-5 w-5 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden
                  >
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

              <ul className="grid gap-3 border-t border-[#E8E2D8]/60 pt-4 text-[#242424] sm:grid-cols-2">
                <li className="flex gap-2.5 text-sm leading-snug md:text-[15px]">
                  <Lock className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#35452E]" strokeWidth={1.75} aria-hidden />
                  <span>Güvenli ödeme</span>
                </li>
                <li className="flex gap-2.5 text-sm leading-snug md:text-[15px]">
                  <Home className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#35452E]" strokeWidth={1.75} aria-hidden />
                  <span>Kapıda ödeme seçeneği</span>
                </li>
              </ul>

              <ProductWhatsappInquiry productName={displayTitle} />
            </div>

            {showDescription ? (
              <p className="mt-8 border-t border-[#E8E2D8]/60 pt-6 text-[15px] leading-relaxed text-[#242424]/85">
                {description}
              </p>
            ) : null}
          </div>
        </div>

        <Campaign995RelatedPackages packages={relatedPackages} />
      </div>
    </div>
  );
}