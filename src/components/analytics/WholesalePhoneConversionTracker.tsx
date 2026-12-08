'use client';

import { useEffect } from 'react';
import { trackWholesalePhoneClickConversion } from '@/lib/analytics/google-ads-wholesale';

/** Yalnızca /toptan-satis içeriğindeki tel: bağlantıları — footer/perakende değil. */
export const TOPTAN_SATIS_PAGE_ROOT_ID = 'toptan-satis-page';

export default function WholesalePhoneConversionTracker() {
  useEffect(() => {
    const root = document.getElementById(TOPTAN_SATIS_PAGE_ROOT_ID);
    if (!root) return;

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href^="tel:"]');
      if (!anchor || !root.contains(anchor)) return;
      trackWholesalePhoneClickConversion();
    };

    root.addEventListener('click', onClick, true);
    return () => root.removeEventListener('click', onClick, true);
  }, []);

  return null;
}