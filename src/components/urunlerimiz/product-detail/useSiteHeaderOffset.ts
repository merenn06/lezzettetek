'use client';

import { useEffect, useState } from 'react';

/** Sticky header yüksekliği — ürün detay galerisi için doğru sticky offset */
export function useSiteHeaderOffset(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const header = document.getElementById('site-header');
    if (!header) return;

    const measure = () => {
      setHeight(Math.round(header.getBoundingClientRect().height));
    };

    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(header);
    window.addEventListener('resize', measure);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return height;
}