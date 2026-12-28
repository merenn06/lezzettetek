'use client';

import Link from 'next/link';
import FreeShippingProgressBar from '@/components/cart/FreeShippingProgressBar';
import CartTotalsBreakdown from '@/components/cart/CartTotalsBreakdown';
import CartWhatsAppSupport from '@/components/whatsapp/CartWhatsAppSupport';
import OnlinePaymentDiscountNotice from '@/components/payment/OnlinePaymentDiscountNotice';
import JarMinimumProgress from '@/components/cart/JarMinimumProgress';
import { clearBuyNowSession } from '@/lib/cart/buy-now-session';
import type { JarMinimumState } from '@/lib/cart/minimum-jars';

type CartOrderSummaryPanelProps = {
  subtotal: number;
  shippingFee: number;
  grandTotal: number;
  basketDiscount: number;
  onlineGrandTotal: number;
  onlineSavings: number;
  formatPrice: (n: number) => string;
  showFreeShippingBar?: boolean;
  showCheckoutCta?: boolean;
  showJarProgress?: boolean;
  jarState: JarMinimumState;
  className?: string;
};

export default function CartOrderSummaryPanel({
  subtotal,
  shippingFee,
  grandTotal,
  basketDiscount,
  onlineGrandTotal,
  onlineSavings,
  formatPrice,
  showFreeShippingBar = true,
  showCheckoutCta = true,
  showJarProgress = true,
  jarState,
  className = '',
}: CartOrderSummaryPanelProps) {
  return (
    <div className={`rounded-lg bg-[#F7F3E8] p-4 md:p-5 ${className}`}>
      <h2 className="font-playfair text-xl font-semibold text-[#242424]">Sipariş Özeti</h2>

      <div className="mt-4">
        <OnlinePaymentDiscountNotice
          productSubtotal={subtotal}
          savingsAmount={onlineSavings}
          showSavings
        />
      </div>

      {showFreeShippingBar && (
        <div className="mt-4">
          <FreeShippingProgressBar
            eligibleProductSubtotal={subtotal}
            formatPrice={formatPrice}
            className="border-0 bg-white/80"
          />
        </div>
      )}

      <div className="mt-4">
        <CartTotalsBreakdown
          productSubtotal={subtotal}
          shippingFee={shippingFee}
          grandTotal={grandTotal}
          basketDiscount={basketDiscount}
          onlineGrandTotal={onlineGrandTotal}
          onlineSavings={onlineSavings}
          formatPrice={formatPrice}
          cartPage
          totalLabel="Toplam tutar"
        />
      </div>

      {showJarProgress && jarState.applies && jarState.progressLabel && (
        <div className="mt-4">
          <JarMinimumProgress
            filled={jarState.filled}
            label={jarState.progressLabel}
            waived={jarState.waived}
          />
        </div>
      )}

      {showCheckoutCta && (
        <>
          {jarState.allowed ? (
            <Link
              href="/checkout"
              onClick={() => clearBuyNowSession()}
              className="btn-retail-buy mt-5 flex min-h-[48px] w-full items-center justify-center rounded-lg text-base transition-colors"
            >
              Sepeti Onayla
            </Link>
          ) : (
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                disabled
                className="btn-retail-buy flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-lg text-base opacity-50"
              >
                Sepeti Onayla
              </button>
              <Link
                href="/urunlerimiz"
                className="btn-retail-add flex min-h-[48px] w-full items-center justify-center rounded-lg text-base transition-colors"
              >
                Ürün Seçmeye Devam Et
              </Link>
            </div>
          )}
          <p className="mt-3 text-center text-[11px] leading-snug text-[#242424]/70">
            Güvenli online ödeme · Kapıda ödeme seçeneği
          </p>
        </>
      )}

      <div className="mt-3 flex justify-center">
        <CartWhatsAppSupport source="cart" linkOnly linkLabel="WhatsApp sipariş desteği" />
      </div>
    </div>
  );
}