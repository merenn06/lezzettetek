'use client';

import Link from 'next/link';
import { isFreeShippingEligible } from '@/lib/shipping';
import { clearBuyNowSession } from '@/lib/cart/buy-now-session';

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
          <p className="retail-amount-total text-lg">{formatPrice(grandTotal)} ₺</p>
          {freeShipping && (
            <p className="mt-0.5 text-[11px] font-semibold text-[#35452E]">Ücretsiz kargo kazanıldı</p>
          )}
        </div>
        <Link
          href="/checkout"
          onClick={() => clearBuyNowSession()}
          className="btn-retail-buy inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg px-5 text-sm transition-colors"
        >
          Alışverişi Tamamla
        </Link>
      </div>
    </div>
  );
}