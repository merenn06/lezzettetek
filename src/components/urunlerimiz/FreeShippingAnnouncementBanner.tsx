'use client';

import { Truck } from 'lucide-react';
import { useFreeShippingPromoActive } from '@/contexts/FreeShippingPromoContext';
import { freeShippingAnnouncement } from '@/lib/shipping/free-shipping-promo';

export default function FreeShippingAnnouncementBanner() {
  const promoActive = useFreeShippingPromoActive();

  return (
    <div className="shipping-banner-blink w-full" role="status">
      <p className="mx-auto flex w-full items-center justify-center gap-2 px-4 py-3 text-center text-lg font-black leading-tight tracking-wide text-white md:gap-3 md:py-3.5 md:text-3xl">
        <Truck className="h-6 w-6 shrink-0 text-white md:h-8 md:w-8" strokeWidth={2.25} aria-hidden />
        <span>{freeShippingAnnouncement(promoActive)}</span>
      </p>
    </div>
  );
}
