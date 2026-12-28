'use client';

import { Truck } from 'lucide-react';
import { useCartFreeShippingPromo } from '@/contexts/FreeShippingPromoContext';
import { MIN_RETAIL_JARS } from '@/lib/cart/minimum-jars';
import {
  FREE_SHIPPING_THRESHOLD,
  freeShippingProgressPercent,
  isFreeShippingEligible,
  remainingForFreeShipping,
} from '@/lib/shipping';
import {
  FREE_SHIPPING_PROMO_CART_LABEL,
  freeShippingPromoMissingJarsMessage,
} from '@/lib/shipping/free-shipping-promo';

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
  /** Kutu oluşturucu: henüz sepette olmayan kutunun kavanoz kapasitesi */
  pendingBoxCapacity?: number;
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
  pendingBoxCapacity = 0,
  formatPrice = defaultFormat,
  className = '',
  compact = false,
}: FreeShippingProgressBarProps) {
  const promo = useCartFreeShippingPromo();
  const remaining = remainingForFreeShipping(eligibleProductSubtotal);
  const thresholdReached = isFreeShippingEligible(eligibleProductSubtotal);
  const missingJars = Math.max(0, promo.missingJars - pendingBoxCapacity);
  const qualified = thresholdReached || (promo.active && missingJars === 0);
  const progress = qualified
    ? 100
    : promo.active
      ? ((MIN_RETAIL_JARS - missingJars) / MIN_RETAIL_JARS) * 100
      : freeShippingProgressPercent(eligibleProductSubtotal);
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
              {promo.active
                ? promo.applies || pendingBoxCapacity === 0
                  ? FREE_SHIPPING_PROMO_CART_LABEL
                  : 'Bu kutuyla kargonuz ücretsiz olacak!'
                : cartAlreadyFreeShipping
                  ? 'Sepetinizde kargo ücretsiz'
                  : freeShippingWithCurrentBox
                    ? 'Bu kutuyla kargonuz ücretsiz olacak!'
                    : 'Tebrikler! Kargonuz ücretsiz.'}
            </span>
          ) : promo.active ? (
            <span className="font-semibold text-[#35452E]">
              {freeShippingPromoMissingJarsMessage(missingJars)}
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
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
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