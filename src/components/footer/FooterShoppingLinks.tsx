'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const linkClass =
  'text-sm text-[#242424] transition-colors hover:text-[#35452E]';

export default function FooterShoppingLinks() {
  const [customBoxEnabled, setCustomBoxEnabled] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/custom-box/config', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.enabled === true) {
          setCustomBoxEnabled(true);
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <nav className="flex flex-col gap-2" aria-label="Alışveriş">
      <h3 className="text-base font-semibold text-[#35452E]">Alışveriş</h3>
      <Link href="/urunlerimiz" className={linkClass}>
        Ürünlerimiz
      </Link>
      <Link href="/995-kampanyasi" className={linkClass}>
        995 TL Kampanyası
      </Link>
      {customBoxEnabled ? (
        <Link href="/kendi-kutunu-olustur" className={linkClass}>
          Kendi Kutunu Oluştur
        </Link>
      ) : null}
      <Link href="/toptan-satis" className={linkClass}>
        Toptan Satış
      </Link>
    </nav>
  );
}