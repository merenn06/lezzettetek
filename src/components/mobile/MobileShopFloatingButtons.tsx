'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useCartFreeShippingPromo } from '@/contexts/FreeShippingPromoContext';
import { useSiteChrome } from '@/contexts/SiteChromeContext';
import WhatsAppSupportLink from '@/components/whatsapp/WhatsAppSupportLink';
import { buildWhatsappCartMessage } from '@/lib/whatsapp/cart-message';
import { WHATSAPP_PRODUCT_LIST_MESSAGE } from '@/lib/whatsapp/constants';
import { useOnlinePaymentDiscountParams } from '@/components/payment/OnlinePaymentDiscountNotice';
import { buildCartOrderTotals } from '@/lib/cart/use-cart-order-totals';

const HIDDEN_PATHS = ['/cart', '/checkout'];

const fabSizeClass =
  'h-12 w-12 md:h-14 md:w-14 shrink-0';
const fabShadow = 'shadow-[0_2px_10px_rgba(36,36,36,0.18)]';

export default function MobileShopFloatingButtons() {
  const pathname = usePathname();
  const { openMiniCart, isMiniCartOpen, getTotalItems, items, customBoxes, getTotalPrice } =
    useCart();
  const { mobileNavOpen, authModalOpen, modalSuppressCount } = useSiteChrome();
  const onlineDiscount = useOnlinePaymentDiscountParams();
  const { applies: freeShippingPromo } = useCartFreeShippingPromo();

  const [scrollFaded, setScrollFaded] = useState(false);

  const totalItems = getTotalItems();
  const subtotal = getTotalPrice();

  const { baseline } = useMemo(
    () => buildCartOrderTotals(subtotal, onlineDiscount, null, freeShippingPromo),
    [subtotal, onlineDiscount, freeShippingPromo]
  );

  const whatsappMessage = useMemo(() => {
    if (items.length === 0 && customBoxes.length === 0) {
      return WHATSAPP_PRODUCT_LIST_MESSAGE;
    }
    const { onlineSavings } = buildCartOrderTotals(subtotal, onlineDiscount, null);
    return buildWhatsappCartMessage({
      items: items.map((i) => ({
        name: i.product.name,
        quantity: i.quantity,
        unitPrice: i.product.price || 0,
      })),
      customBoxes,
      couponCode: null,
      onlinePaymentSavingsHint: onlineSavings > 0.005 ? onlineSavings : undefined,
      freeShippingPromo,
    });
  }, [items, customBoxes, subtotal, onlineDiscount, freeShippingPromo]);

  useEffect(() => {
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    const onScroll = () => {
      setScrollFaded(true);
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        setScrollFaded(false);
        idleTimer = null;
      }, 500);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (idleTimer) clearTimeout(idleTimer);
    };
  }, []);

  const hidden =
    HIDDEN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    isMiniCartOpen ||
    mobileNavOpen ||
    authModalOpen ||
    modalSuppressCount > 0;

  const onCartClick = useCallback(() => {
    openMiniCart();
  }, [openMiniCart]);

  if (hidden) return null;

  const badgeLabel = totalItems > 99 ? '99+' : String(totalItems);

  return (
    <div
      className={`group/fab fixed z-[38] flex max-w-[calc(100vw-1rem)] flex-col items-center gap-3 transition-opacity duration-300 ease-out md:max-w-none ${
        scrollFaded ? 'opacity-45 md:group-hover/fab:opacity-100' : 'opacity-100'
      } right-4 bottom-[max(20px,env(safe-area-inset-bottom,0px))] md:right-6 md:bottom-[max(24px,env(safe-area-inset-bottom,0px))]`}
    >
      <button
        type="button"
        data-cart-trigger
        onClick={onCartClick}
        className={`relative flex items-center justify-center rounded-full bg-[#35452E] text-white transition-colors hover:bg-[#2a3724] ${fabSizeClass} ${fabShadow}`}
        aria-label={totalItems > 0 ? `Sepeti aç, ${totalItems} ürün` : 'Sepeti aç'}
      >
        <ShoppingBag className="h-5 w-5 md:h-6 md:w-6" strokeWidth={1.75} aria-hidden />
        {totalItems > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-[#35452E] ring-2 ring-[#35452E] md:-right-1 md:-top-1">
            {badgeLabel}
          </span>
        )}
      </button>

      <WhatsAppSupportLink
        message={whatsappMessage}
        source="mobile_fab"
        cartValue={baseline.total}
        itemCount={totalItems}
        className={`flex items-center justify-center rounded-full bg-[#25D366] text-white transition-opacity hover:opacity-95 ${fabSizeClass} ${fabShadow}`}
        aria-label="WhatsApp sipariş desteği"
      >
        <WhatsAppIcon />
      </WhatsAppSupportLink>
    </div>
  );
}

function WhatsAppIcon() {
  return (
    <svg className="h-6 w-6 md:h-7 md:w-7" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}