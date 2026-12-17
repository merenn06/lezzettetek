'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/contexts/CartContext';
import { campaign995DetailPath } from '@/lib/campaign995/packages';
import { formatCampaignPackagePrice } from '@/lib/campaign995/package-display-title';
import { resolveCampaign995ImageUrl } from '@/lib/campaign995/resolve-image-url';
import type { Campaign995PackageView } from '@/types/campaign995-package';
import BuyNowButton from '@/components/cart/BuyNowButton';
import { useBuyNow } from '@/hooks/useBuyNow';

type Campaign995RelatedPackagesProps = {
  packages: Campaign995PackageView[];
};

export default function Campaign995RelatedPackages({ packages }: Campaign995RelatedPackagesProps) {
  if (packages.length === 0) return null;

  return (
    <section
      className="mt-12 border-t border-[#E8E2D8] pt-10 md:mt-14 md:pt-12"
      aria-labelledby="campaign995-related-heading"
    >
      <h2
        id="campaign995-related-heading"
        className="font-playfair text-xl font-semibold text-[#242424] md:text-2xl"
      >
        Diğer 995 TL Kampanyaları
      </h2>

      <ul className="mt-5 flex gap-3 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible lg:pb-0 [&::-webkit-scrollbar]:hidden">
        {packages.map((pkg) => (
          <li
            key={pkg.id}
            className="flex w-[min(44vw,11.5rem)] shrink-0 min-h-0 sm:w-[11.75rem] lg:w-auto lg:shrink"
          >
            <RelatedPackageCard pkg={pkg} />
          </li>
        ))}
      </ul>

      <div className="mt-6 text-center md:mt-8">
        <Link
          href="/995-kampanyasi"
          className="inline-flex min-h-[44px] items-center justify-center text-sm font-semibold text-[#35452E] underline-offset-4 transition-colors hover:text-[#2a3724] hover:underline md:text-[15px]"
        >
          Tüm Kampanyaları Gör
        </Link>
      </div>
    </section>
  );
}

function RelatedPackageCard({ pkg }: { pkg: Campaign995PackageView }) {
  const { addItem } = useCart();
  const { buyNow, pendingProductId } = useBuyNow();
  const [imageFailed, setImageFailed] = useState(false);
  const imageSrc = resolveCampaign995ImageUrl(
    pkg.slug,
    pkg.image,
    pkg.cartProduct.image_url || null
  );
  const showImage = Boolean(imageSrc) && !imageFailed;
  const inStock = pkg.cartProduct.stock > 0;
  const packLabel = pkg.quantityLabel.trim();
  const productName = pkg.name.trim();

  return (
    <article className="flex h-full w-full flex-col bg-white">
      <Link
        href={campaign995DetailPath(pkg.slug)}
        className="relative h-[148px] w-full shrink-0 overflow-hidden bg-white sm:h-[160px] lg:h-[210px]"
      >
        {showImage ? (
          <Image
            src={imageSrc!}
            alt=""
            fill
            sizes="(max-width: 1024px) 45vw, 280px"
            className="object-contain p-1"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="absolute inset-0 bg-[#F7F3E8]" aria-hidden />
        )}
      </Link>
      <div className="flex flex-1 flex-col pt-2">
        {packLabel ? (
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#35452E] md:text-xs">
            {packLabel}
          </p>
        ) : null}
        {productName ? (
          <Link href={campaign995DetailPath(pkg.slug)} className="mt-0.5 block flex-1">
            <h3 className="retail-product-name line-clamp-2 text-xs leading-snug hover:text-[#35452E] md:text-[13px]">
              {productName}
            </h3>
          </Link>
        ) : null}
        <p className="retail-amount mt-1.5 text-sm md:text-base">
          {formatCampaignPackagePrice(pkg.price)} ₺
        </p>
        <div className="mt-2 flex flex-col gap-2">
          <BuyNowButton
            disabled={!inStock}
            pending={pendingProductId === pkg.cartProduct.id}
            onClick={() =>
              buyNow(
                {
                  ...pkg.cartProduct,
                  image_url: pkg.cartProduct.image_url || pkg.image || '',
                },
                1
              )
            }
            className="min-h-[40px] px-2 text-xs md:text-sm"
          />
          <button
            type="button"
            disabled={!inStock}
            onClick={() =>
              addItem({
                ...pkg.cartProduct,
                image_url: pkg.cartProduct.image_url || pkg.image || '',
              })
            }
            className="btn-retail-add flex min-h-[40px] w-full items-center justify-center rounded-lg px-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          >
            Sepete Ekle
          </button>
        </div>
      </div>
    </article>
  );
}