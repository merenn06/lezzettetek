'use client';

import Link from 'next/link';
import { isFreeShippingEligible } from '@/lib/shipping';

type CartMobileCheckoutBarProps = {
  grandTotal: number;
  formatPrice: (n: number) => string;
  productSubtotal: number;
  visible: boolean;
};

export default function CartMobileCheckoutBar({
  grandTotal,
  formatPrice,
  productSubtotal,
  visible,
}: CartMobileCheckoutBarProps) {
  if (!visible) return null;

  const freeShipping = isFreeShippingEligible(productSubtotal);

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8E2D8] bg-white/95 backdrop-blur-sm lg:hidden"
      role="region"
      aria-label="Hızlı ödeme"
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#242424]/65">Toplam tutar</p>
          <p className="text-lg font-bold tabular-nums text-[#35452E]">{formatPrice(grandTotal)} ₺</p>
          {freeShipping && (
            <p className="mt-0.5 text-[11px] font-semibold text-[#35452E]">Ücretsiz kargo kazanıldı</p>
          )}
        </div>
        <Link
          href="/checkout"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-[#35452E] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#2a3724]"
        >
          Alışverişi Tamamla
        </Link>
      </div>
    </div>
  );
}