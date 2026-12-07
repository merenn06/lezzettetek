'use client';

import { usePathname } from 'next/navigation';
import { useCart } from '@/contexts/CartContext';
import FreeShippingProgressBar from '@/components/cart/FreeShippingProgressBar';
import { CAMPAIGN_995_PRICE } from '@/lib/campaign995/packages';
import { isFreeShippingEligible } from '@/lib/shipping';

const formatPrice = (n: number) =>
  n.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

function isSingle995PackSubtotal(subtotal: number): boolean {
  return Math.abs(subtotal - CAMPAIGN_995_PRICE) < 0.01;
}

export default function CartAddedToast() {
  const pathname = usePathname();
  const { showCartAddedToast, isMiniCartOpen, getTotalPrice } = useCart();

  if (!showCartAddedToast || isMiniCartOpen) return null;

  const onCampaign995Page = pathname.startsWith('/995-kampanyasi');
  const subtotal = getTotalPrice();
  const singlePack = isSingle995PackSubtotal(subtotal);
  const freeShipping = isFreeShippingEligible(subtotal);

  if (!onCampaign995Page) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 left-1/2 z-[60] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg bg-[#35452E] px-4 py-3 text-center text-sm font-medium text-white shadow-sm md:bottom-auto md:top-24"
      >
        Ürün sepetinize eklendi
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 left-1/2 z-[60] w-[min(100vw-2rem,22rem)] -translate-x-1/2 rounded-lg bg-[#35452E] px-4 py-3 text-white shadow-sm md:bottom-auto md:top-24 md:w-[min(100vw-2rem,24rem)]"
    >
      {singlePack && !freeShipping ? (
        <>
          <p className="text-center text-sm font-semibold">Kampanya paketiniz sepete eklendi.</p>
          <p className="mt-1 text-center text-xs leading-snug text-white/90">
            Bir paket daha seçin, ücretsiz kargodan yararlanın!
          </p>
        </>
      ) : (
        <p className="text-center text-sm font-semibold">Ürün sepetinize eklendi</p>
      )}
      <div className="mt-2.5">
        <FreeShippingProgressBar
          eligibleProductSubtotal={subtotal}
          formatPrice={formatPrice}
          compact
          className="border-[#E8E2D8] bg-[#F7F3E8]"
        />
      </div>
    </div>
  );
}