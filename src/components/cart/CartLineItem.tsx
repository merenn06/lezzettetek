'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Minus, Plus, X } from 'lucide-react';
import WickerBasket from '@/components/manav/WickerBasket';
import { isMarketProduct, marketBlockReason } from '@/lib/manav/market-product';
import type { Product } from '@/types/product';

type CartLineItemProps = {
  product: Product;
  quantity: number;
  imageUrl?: string | null;
  productHref: string;
  formatPrice: (n: number) => string;
  onDecrease: () => void;
  onIncrease: () => void;
  onRemove: () => void;
};

export default function CartLineItem({
  product,
  quantity,
  imageUrl,
  productHref,
  formatPrice,
  onDecrease,
  onIncrease,
  onRemove,
}: CartLineItemProps) {
  const unitPrice = product.price || 0;
  const lineTotal = unitPrice * quantity;
  const src = imageUrl || product.image_url;

  return (
    <article className="flex gap-3 border-b border-[#E8E2D8] py-4 first:pt-0 last:border-b-0 md:gap-4 md:py-4">
      <Link
        href={productHref}
        className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-white md:h-[7.75rem] md:w-[7.75rem]"
      >
        {src ? (
          <Image
            src={src}
            alt=""
            fill
            sizes="(max-width: 768px) 96px, 124px"
            className="object-contain p-1.5"
          />
        ) : isMarketProduct(product) ? (
          <span className="flex h-full items-center justify-center p-1.5">
            <WickerBasket slug={product.slug} color={product.swatch_color} />
          </span>
        ) : (
          <span className="flex h-full items-center justify-center text-xs text-[#242424]/40">Görsel yok</span>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={productHref}
            className="retail-product-name break-words pr-1 text-[15px] leading-snug hover:text-[#35452E] md:text-base"
          >
            {product.name}
          </Link>
          <p className="retail-amount shrink-0 text-base">
            {formatPrice(lineTotal)} ₺
          </p>
        </div>
        <p className="mt-0.5 text-xs text-[#242424] md:text-sm">
          Birim: <span className="retail-amount">{formatPrice(unitPrice)} ₺</span>
          {isMarketProduct(product) && product.unit_label ? ` / ${product.unit_label}` : ''}
        </p>
        {isMarketProduct(product) && marketBlockReason(product) && (
          <p role="status" className="mt-1 text-sm font-medium text-[#B23A2B]">
            Bugün satışta değil. Siparişi tamamlamak için sepetten kaldırın.
          </p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#E8E2D8]" aria-label="Adet">
            <button
              type="button"
              onClick={onDecrease}
              className="inline-flex h-11 w-11 items-center justify-center text-[#35452E] transition-colors hover:bg-[#F7F3E8] md:h-10 md:w-10"
              aria-label="Adeti azalt"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="min-w-[2.5rem] border-x border-[#E8E2D8] py-1 text-center text-sm font-semibold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={onIncrease}
              className="inline-flex h-11 w-11 items-center justify-center bg-[#35452E] text-white transition-colors hover:bg-[#2a3724] md:h-10 md:w-10"
              aria-label="Adeti artır"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onRemove}
            className="inline-flex min-h-[44px] items-center gap-1 px-1 text-sm font-medium text-[#242424]/55 transition-colors hover:text-red-700"
            aria-label="Sepetten kaldır"
          >
            <X className="h-4 w-4" strokeWidth={2} />
            Kaldır
          </button>
        </div>
      </div>
    </article>
  );
}