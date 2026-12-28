'use client';

import { useMemo } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useCartFreeShippingPromo } from '@/contexts/FreeShippingPromoContext';
import { buildWhatsappCartMessage } from '@/lib/whatsapp/cart-message';
import { estimateOnlinePaymentSavings } from '@/lib/shipping/order-totals';
import { useOnlinePaymentDiscountParams } from '@/components/payment/OnlinePaymentDiscountNotice';
import { buildCartOrderTotals } from '@/lib/cart/use-cart-order-totals';
import WhatsAppSupportLink from '@/components/whatsapp/WhatsAppSupportLink';
import type { WhatsappClickSource } from '@/lib/whatsapp/constants';

type CartWhatsAppSupportProps = {
  source: WhatsappClickSource;
  couponCode?: string | null;
  compact?: boolean;
  /** Mini sepet: yalnızca küçük bağlantı */
  linkOnly?: boolean;
  linkLabel?: string;
};

export default function CartWhatsAppSupport({
  source,
  couponCode = null,
  compact = false,
  linkOnly = false,
  linkLabel = 'WhatsApp desteği',
}: CartWhatsAppSupportProps) {
  const { items, customBoxes, getTotalPrice, getTotalItems } = useCart();
  const subtotal = getTotalPrice();
  const onlineDiscount = useOnlinePaymentDiscountParams();
  const { applies: freeShippingPromo } = useCartFreeShippingPromo();
  const { baseline, onlineSavings } = useMemo(
    () => buildCartOrderTotals(subtotal, onlineDiscount, couponCode, freeShippingPromo),
    [subtotal, onlineDiscount, couponCode, freeShippingPromo]
  );

  const message = useMemo(
    () =>
      buildWhatsappCartMessage({
        items: items.map((i) => ({
          name: i.product.name,
          quantity: i.quantity,
          unitPrice: i.product.price || 0,
        })),
        customBoxes,
        couponCode,
        onlinePaymentSavingsHint: onlineSavings > 0.005 ? onlineSavings : undefined,
        freeShippingPromo,
      }),
    [items, customBoxes, couponCode, onlineSavings, freeShippingPromo]
  );

  const itemCount = getTotalItems();
  const cartValue = baseline.total;

  if (itemCount === 0 && customBoxes.length === 0 && source !== 'checkout') {
    return null;
  }

  if (linkOnly) {
    return (
      <WhatsAppSupportLink
        message={message}
        source={source}
        cartValue={cartValue}
        itemCount={itemCount}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#35452E] underline decoration-[#35452E]/30 underline-offset-2 transition-colors hover:text-[#2a3724]"
      >
        <WhatsAppIcon />
        {linkLabel}
      </WhatsAppSupportLink>
    );
  }

  return (
    <div
      className={`rounded-lg border border-[#E8E2D8] bg-[#FAF8F3] ${compact ? 'p-2.5' : 'p-3.5'}`}
    >
      <p className={`font-semibold text-[#242424] ${compact ? 'text-xs' : 'text-sm'}`}>
        Sipariş verirken yardıma mı ihtiyacınız var?
      </p>
      {!compact && (
        <p className="mt-1 text-xs leading-snug text-[#242424]/75">
          Sepet özetinizi mesaja ekleyerek WhatsApp destek hattına yazabilirsiniz.
        </p>
      )}
      <WhatsAppSupportLink
        message={message}
        source={source}
        cartValue={cartValue}
        itemCount={itemCount}
        className={`mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#35452E]/35 bg-white px-3 py-2 text-center text-xs font-semibold text-[#35452E] transition-colors hover:bg-[#F0E5D5] ${
          compact ? 'py-1.5' : 'text-sm py-2'
        }`}
      >
        <WhatsAppIcon />
        WhatsApp ile Destek Al
      </WhatsAppSupportLink>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}