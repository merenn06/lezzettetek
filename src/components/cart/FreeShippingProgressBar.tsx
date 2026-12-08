'use client';

import { Truck } from 'lucide-react';
import {
  FREE_SHIPPING_THRESHOLD,
  freeShippingProgressPercent,
  isFreeShippingEligible,
  remainingForFreeShipping,
} from '@/lib/shipping';

type FreeShippingProgressBarProps = {
  /** İndirim sonrası ürün toplamı; sepette genelde kupon yok */
  eligibleProductSubtotal: number;
  /**
   * Kutu oluşturucu: sepetteki tutar (devam eden kutu hariç).
   * Sepet zaten ücretsiz kargodaysa ayrı mesaj gösterilir.
   */
  cartEligibleProductSubtotal?: number;
  /** Sepet eşiğin altındayken bu kutu ile ücretsiz kargo sağlanacaksa */
  freeShippingWithCurrentBox?: boolean;
  formatPrice?: (n: number) => string;
  className?: string;
  compact?: boolean;
};

const defaultFormat = (n: number) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export default function FreeShippingProgressBar({
  eligibleProductSubtotal,
  cartEligibleProductSubtotal,
  freeShippingWithCurrentBox = false,
  formatPrice = defaultFormat,
  className = '',
  compact = false,
}: FreeShippingProgressBarProps) {
  const remaining = remainingForFreeShipping(eligibleProductSubtotal);
  const qualified = isFreeShippingEligible(eligibleProductSubtotal);
  const progress = freeShippingProgressPercent(eligibleProductSubtotal);
  const cartAlreadyFreeShipping =
    cartEligibleProductSubtotal != null &&
    isFreeShippingEligible(cartEligibleProductSubtotal);

  return (
    <div
      className={`rounded-lg px-3 py-2.5 ${compact ? 'py-2' : ''} ${className || 'border border-[#E8E2D8] bg-[#F7F3E8]'}`}
    >
      <div className="mb-1.5 flex items-start gap-2">
        <Truck
          className="mt-0.5 h-4 w-4 shrink-0 text-[#35452E]"
          strokeWidth={1.75}
          aria-hidden
        />
        <p className={`text-[#242424] leading-snug ${compact ? 'text-xs' : 'text-sm'}`}>
          {qualified ? (
            <span className="font-semibold text-[#35452E]">
              {cartAlreadyFreeShipping
                ? 'Sepetinizde kargo ücretsiz'
                : freeShippingWithCurrentBox
                  ? 'Bu kutuyla kargonuz ücretsiz olacak!'
                  : 'Tebrikler! Kargonuz ücretsiz.'}
            </span>
          ) : (
            <>
              <span className="font-semibold text-[#35452E]">
                Ücretsiz kargoya sadece {formatPrice(remaining)} TL kaldı!
              </span>
              <span className="mt-0.5 block text-[#242424]/75 text-[11px]">
                {formatPrice(FREE_SHIPPING_THRESHOLD)} TL ve üzeri ücretsiz kargo
              </span>
            </>
          )}
        </p>
      </div>
      <div
        className="h-1.5 w-full overflow-hidden rounded-full bg-white/80"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={FREE_SHIPPING_THRESHOLD}
        aria-valuenow={Math.min(eligibleProductSubtotal, FREE_SHIPPING_THRESHOLD)}
        aria-label={qualified ? 'Ücretsiz kargo kazanıldı' : 'Ücretsiz kargo ilerlemesi'}
      >
        <div
          className="h-full rounded-full bg-[#35452E] transition-[width] duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}