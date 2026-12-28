'use client';

import { useOnlinePaymentDiscountConfig } from '@/components/payment/OnlinePaymentDiscountNotice';
import { useFreeShippingPromoActive } from '@/contexts/FreeShippingPromoContext';
import { formatFreeShippingAnnouncement } from '@/lib/shipping';
import {
  BASKET_DISCOUNT_ANNOUNCEMENT,
  combinedOnlineDiscountAnnouncement,
} from '@/lib/shipping/basket-discount';
import { FREE_SHIPPING_PROMO_LABEL } from '@/lib/shipping/free-shipping-promo';

const freeShippingStripLabel = formatFreeShippingAnnouncement();

const BASE_ITEMS = [
  { id: 'since', label: "2004'ten beri" },
  { id: 'ship', label: freeShippingStripLabel },
  { id: 'cod', label: 'Kapıda ödeme seçeneği' },
] as const;

type StoreAdvantageStripProps = {
  /** Ürünlerimiz bannerının altındaki şerit; ana sayfa varsayılan kargo metnini korur. */
  shipLabel?: string;
};

export default function StoreAdvantageStrip({ shipLabel }: StoreAdvantageStripProps = {}) {
  const { active, marketingLine, percent } = useOnlinePaymentDiscountConfig();
  const promoActive = useFreeShippingPromoActive();
  const shipText = shipLabel ?? (promoActive ? FREE_SHIPPING_PROMO_LABEL : freeShippingStripLabel);

  return (
    <div className="border-b border-[#E8E2D8]/50 bg-white">
      <ul className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 py-2.5 text-[15px] font-medium text-[#242424] md:gap-x-10 md:text-base">
        {BASE_ITEMS.slice(0, 1).map((item) => (
          <li key={item.id} className="flex items-center gap-2 whitespace-nowrap">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#35452E]" aria-hidden />
            {item.label}
          </li>
        ))}
        {active && marketingLine && (
          <li className="flex items-center gap-2 whitespace-nowrap font-semibold text-[#35452E]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#35452E]" aria-hidden />
            {marketingLine}
          </li>
        )}
        <li className="flex items-center gap-2 text-center font-semibold text-[#35452E]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#35452E]" aria-hidden />
          {BASKET_DISCOUNT_ANNOUNCEMENT}
        </li>
        {active && percent > 0 && (
          <li className="flex items-center gap-2 text-center font-semibold text-[#35452E]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#35452E]" aria-hidden />
            {combinedOnlineDiscountAnnouncement(percent)}
          </li>
        )}
        {BASE_ITEMS.slice(1).map((item) => (
          <li key={item.id} className="flex items-center gap-2 whitespace-nowrap">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#35452E]" aria-hidden />
            {item.id === 'ship' ? shipText : item.label}
          </li>
        ))}
      </ul>
    </div>
  );
}