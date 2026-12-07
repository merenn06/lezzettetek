'use client';

import ProductImageSlider from '@/components/ProductImageSlider';
import { Minus, Plus } from 'lucide-react';
import type { CustomBoxCatalogProduct } from '@/types/custom-box';
import { formatTurkishLira } from '@/lib/format/currency';
import { calculateRealDiscountPercent } from '@/lib/custom-box/size-pricing';

type CustomBoxProductCardProps = {
  product: CustomBoxCatalogProduct;
  quantity: number;
  canAddMore: boolean;
  /** Kapasite sınırı olmadan istediği kadar ekleyebilir (taze enginar) */
  unlimitedCapacity?: boolean;
  /** Kutu fiyatı tanımlı değilse sepete eklenemez */
  purchasable?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
};

export default function CustomBoxProductCard({
  product,
  quantity,
  canAddMore,
  unlimitedCapacity = false,
  purchasable = true,
  onDecrease,
  onIncrease,
}: CustomBoxProductCardProps) {
  const selected = quantity > 0;
  const hasBoxPrice =
    product.unitJarPrice != null && Number.isFinite(product.unitJarPrice);
  const canPurchase = purchasable && hasBoxPrice;
  const retail = product.retailPrice;
  const discountPct =
    hasBoxPrice && retail != null
      ? calculateRealDiscountPercent(retail, product.unitJarPrice)
      : 0;

  return (
    <article className="flex h-full min-w-0 flex-col bg-white">
      <div className="relative aspect-square w-full overflow-hidden bg-white">
        {product.imageUrl || product.secondaryImageUrl ? (
          <ProductImageSlider
            images={[product.imageUrl, product.secondaryImageUrl]}
            alt={product.displayName}
            sizes="(max-width: 768px) 50vw, 33vw"
            className="h-full w-full"
            imageClassName="object-contain p-2 md:p-3"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-[#242424]/35">Görsel yok</span>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col pt-3">
        {hasBoxPrice ? (
          <div>
            {retail != null && retail > (product.unitJarPrice ?? 0) ? (
              <p className="text-xs text-[#242424]/55 line-through md:text-sm">
                Tekli {formatTurkishLira(retail)}
              </p>
            ) : null}
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[#35452E]/80 md:text-xs">
              {unlimitedCapacity ? 'Paket fiyatı' : 'Kutu fiyatı'}
            </p>
            <p className="text-xl font-bold tracking-tight text-[#35452E] md:text-2xl">
              {formatTurkishLira(product.unitJarPrice!)}
            </p>
            {discountPct > 0 ? (
              <p className="text-xs font-medium text-[#35452E]/90">
                Tekliye göre %{discountPct} tasarruf
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-base font-semibold leading-snug text-[#242424]/75 md:text-[17px]">
            Fiyat belirlenecek
          </p>
        )}
        <h3 className="mt-1 line-clamp-3 min-h-[3.25rem] flex-1 text-base font-semibold leading-snug text-[#242424]">
          {product.displayName}
        </h3>
        {product.gramaj ? (
          <p className="mt-0.5 text-sm text-[#242424]/75">{product.gramaj}</p>
        ) : (
          <p className="mt-0.5 text-sm text-transparent" aria-hidden>
            —
          </p>
        )}

        <div
          className={`mt-3 flex w-full items-center justify-between rounded-lg border px-1 transition-colors ${
            selected ? 'border-[#35452E] bg-[#F7F3E8]/50' : 'border-[#E8E2D8] bg-white'
          }`}
        >
          <button
            type="button"
            aria-label={`${product.displayName} azalt`}
            onClick={onDecrease}
            disabled={quantity <= 0}
            className="inline-flex h-11 min-h-[44px] w-11 items-center justify-center rounded-md text-[#35452E] transition-colors hover:bg-[#F7F3E8] disabled:opacity-40"
          >
            <Minus className="h-5 w-5" />
          </button>
          <span className="min-w-[2.5rem] text-center text-lg font-semibold text-[#242424]">{quantity}</span>
          <button
            type="button"
            aria-label={`${product.displayName} artır`}
            onClick={onIncrease}
            disabled={!canPurchase || (!unlimitedCapacity && !canAddMore && quantity === 0)}
            className="inline-flex h-11 min-h-[44px] w-11 items-center justify-center rounded-md bg-[#35452E] text-white transition-colors hover:bg-[#2a3724] disabled:opacity-40"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>
    </article>
  );
}