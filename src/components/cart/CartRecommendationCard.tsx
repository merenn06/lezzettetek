'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import type { Product } from '@/types/product';
import { getProductDetailPath } from '@/lib/products/product-detail-path';

type CartRecommendationCardProps = {
  product: Product;
  formatPrice: (n: number) => string;
  onAdd: () => void;
  freeShippingHint?: boolean;
  className?: string;
};

export default function CartRecommendationCard({
  product,
  formatPrice,
  onAdd,
  freeShippingHint = false,
  className = '',
}: CartRecommendationCardProps) {
  const href = getProductDetailPath(product);

  return (
    <article
      className={`flex min-w-[148px] max-w-[168px] shrink-0 flex-col rounded-lg border border-[#E8E2D8] bg-white p-2.5 sm:min-w-0 sm:max-w-none ${className}`}
    >
      <Link href={href} className="relative mx-auto h-[90px] w-[90px] shrink-0 overflow-hidden rounded-md bg-white">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt=""
            fill
            sizes="100px"
            className="object-contain p-1"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-[10px] text-[#242424]/35">Görsel yok</span>
        )}
      </Link>

      <Link href={href} className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs font-semibold leading-snug text-[#242424] hover:text-[#35452E]">
        {product.name}
      </Link>

      {freeShippingHint && (
        <p className="mt-1 text-[10px] font-semibold leading-snug text-[#35452E]">Kargo bedava!</p>
      )}

      <p className="mt-1 text-sm font-bold tabular-nums text-[#35452E]">{formatPrice(product.price)} ₺</p>

      <button
        type="button"
        onClick={onAdd}
        className="mt-2 inline-flex min-h-[36px] w-full items-center justify-center gap-1 rounded-md bg-[#35452E] text-xs font-semibold text-white transition-colors hover:bg-[#2a3724]"
        aria-label={`${product.name} sepete ekle`}
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden />
        Ekle
      </button>
    </article>
  );
}