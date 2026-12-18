'use client';

import Link from 'next/link';
import { isFreeShippingEligible } from '@/lib/shipping';
import { clearBuyNowSession } from '@/lib/cart/buy-now-session';
import JarMinimumProgress from '@/components/cart/JarMinimumProgress';
import type { JarMinimumState } from '@/lib/cart/minimum-jars';

type CartMobileCheckoutBarProps = {
  grandTotal: number;
  formatPrice: (n: number) => string;
  productSubtotal: number;
  jarState: JarMinimumState;
  visible: boolean;
};

export default function CartMobileCheckoutBar({
  grandTotal,
  formatPrice,
  productSubtotal,
  jarState,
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
      <div className="mx-auto flex max-w-[1440px] flex-col gap-2 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
        {jarState.applies && jarState.progressLabel && (
          <JarMinimumProgress
            filled={jarState.filled}
            label={jarState.progressLabel}
            waived={jarState.waived}
            compact
          />
        )}
        <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#242424]/65">Toplam tutar</p>
          <p className="retail-amount-total text-lg">{formatPrice(grandTotal)} ₺</p>
          {freeShipping && (
            <p className="mt-0.5 text-[11px] font-semibold text-[#35452E]">Ücretsiz kargo kazanıldı</p>
          )}
        </div>
        {jarState.allowed ? (
          <Link
            href="/checkout"
            onClick={() => clearBuyNowSession()}
            className="btn-retail-buy inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg px-5 text-sm transition-colors"
          >
            Sepeti Onayla
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="btn-retail-buy inline-flex min-h-[44px] shrink-0 cursor-not-allowed items-center justify-center rounded-lg px-5 text-sm opacity-50"
          >
            Sepeti Onayla
          </button>
        )}
        </div>
        {!jarState.allowed && (
          <Link
            href="/urunlerimiz"
            className="btn-retail-add flex min-h-[44px] w-full items-center justify-center rounded-lg text-sm transition-colors"
          >
            Ürün Seçmeye Devam Et
          </Link>
        )}
      </div>
    </div>
  );
}