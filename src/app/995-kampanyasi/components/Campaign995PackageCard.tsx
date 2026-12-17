'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/contexts/CartContext';
import { campaign995DetailPath } from '@/lib/campaign995/packages';
import {
  campaignPackageTitle,
  formatCampaignPackagePrice,
} from '@/lib/campaign995/package-display-title';
import { resolveCampaign995ImageUrl } from '@/lib/campaign995/resolve-image-url';
import type { Campaign995PackageView } from '@/types/campaign995-package';
import BuyNowButton from '@/components/cart/BuyNowButton';
import { useBuyNow } from '@/hooks/useBuyNow';

type Campaign995PackageCardProps = {
  pkg: Campaign995PackageView;
};


export default function Campaign995PackageCard({ pkg }: Campaign995PackageCardProps) {
  const { addItem } = useCart();
  const { buyNow, pendingProductId } = useBuyNow();
  const [imageFailed, setImageFailed] = useState(false);

  const detailHref = campaign995DetailPath(pkg.slug);
  const imageSrc = resolveCampaign995ImageUrl(
    pkg.slug,
    pkg.image,
    pkg.cartProduct.image_url || null
  );
  const showImage = Boolean(imageSrc) && !imageFailed;

  const displayTitle = campaignPackageTitle(pkg.quantityLabel, pkg.name);
  const packQty = pkg.packQuantity > 0 ? pkg.packQuantity : 1;
  const unitPrice = pkg.price / packQty;

  const productForCart = {
    ...pkg.cartProduct,
    image_url: pkg.cartProduct.image_url || pkg.image || '',
  };

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(productForCart);
  };

  return (
    <article className="group flex h-full flex-col bg-white">
      <div className="relative aspect-square w-full overflow-hidden bg-white">
        <Link href={detailHref} className="absolute inset-0 flex items-center justify-center p-1.5 md:p-2">
          {showImage ? (
            <Image
              src={imageSrc!}
              alt=""
              fill
              className="object-contain transition-transform duration-300 group-hover:scale-[1.02]"
              sizes="(max-width: 1024px) 50vw, 25vw"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className="absolute inset-0 bg-[#F7F3E8]" aria-hidden />
          )}
        </Link>
      </div>

      <div className="flex flex-1 flex-col pt-2">
        <p className="retail-amount text-lg tracking-tight md:text-xl">
          {formatCampaignPackagePrice(pkg.price)} ₺
        </p>
        <Link href={detailHref} className="mt-1 block min-h-[2.75rem] flex-1 md:min-h-[3rem]">
          <h3 className="retail-product-name line-clamp-3 text-sm leading-snug transition-colors group-hover:text-[#35452E] md:text-[15px]">
            {displayTitle}
          </h3>
        </Link>
        <p className="mt-1 text-xs text-[#242424] md:text-[13px]">
          Adet fiyatı: <span className="retail-amount">{formatCampaignPackagePrice(unitPrice)} TL</span>
        </p>

        <div className="mt-auto flex flex-col gap-2 pt-2.5">
        <BuyNowButton
          disabled={Math.floor(Number(pkg.cartProduct.stock) || 0) <= 0}
          pending={pendingProductId === pkg.cartProduct.id}
          onClick={() => buyNow(productForCart, 1)}
        />
        <button
          type="button"
          onClick={handleAddToCart}
          className="btn-retail-add flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg px-3 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35452E] focus-visible:ring-offset-2"
          aria-label={`${displayTitle} sepete ekle`}
        >
          <CartIcon />
          Sepete Ekle
        </button>
        </div>
      </div>
    </article>
  );
}

function CartIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden>
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
      />
    </svg>
  );
}