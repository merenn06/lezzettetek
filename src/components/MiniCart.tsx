'use client';

import { useCart } from '@/contexts/CartContext';
import { useCartFreeShippingPromo } from '@/contexts/FreeShippingPromoContext';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { getProductDetailPath } from '@/lib/products/product-detail-path';
import FreeShippingProgressBar from '@/components/cart/FreeShippingProgressBar';
import CartUpsellSuggestions from '@/components/cart/CartUpsellSuggestions';
import CartCustomBoxCard from '@/components/cart/CartCustomBoxCard';
import CartTotalsBreakdown, {
  MiniCartOnlineAdvantage,
} from '@/components/cart/CartTotalsBreakdown';
import { useOnlinePaymentDiscountParams } from '@/components/payment/OnlinePaymentDiscountNotice';
import { useCartOrderTotals } from '@/lib/cart/use-cart-order-totals';
import CartWhatsAppSupport from '@/components/whatsapp/CartWhatsAppSupport';
import { clearBuyNowSession } from '@/lib/cart/buy-now-session';
import { evaluateJarMinimum } from '@/lib/cart/minimum-jars';
import WickerBasket from '@/components/manav/WickerBasket';
import { isMarketProduct } from '@/lib/manav/market-product';
import JarMinimumProgress from '@/components/cart/JarMinimumProgress';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function MiniCart() {
  const {
    items,
    isMiniCartOpen,
    closeMiniCart,
    getTotalItems,
    getTotalPrice,
    customBoxes,
    removeCustomBox,
    removeItem,
    increaseQuantity,
    decreaseQuantity,
  } = useCart();

  const cartRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const totalItems = getTotalItems();

  const formatPrice = (price: number) =>
    price.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (cartRef.current && !cartRef.current.contains(event.target as Node)) {
        const target = event.target as HTMLElement;
        if (!target.closest('[data-cart-trigger]')) {
          closeMiniCart();
        }
      }
    };

    if (isMiniCartOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMiniCartOpen, closeMiniCart]);

  useEffect(() => {
    if (!isMiniCartOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMiniCartOpen]);

  useEffect(() => {
    if (!isMiniCartOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMiniCart();
        return;
      }

      if (event.key !== 'Tab' || !cartRef.current) return;

      const nodes = Array.from(cartRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
      );
      if (nodes.length === 0) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();

    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isMiniCartOpen, closeMiniCart]);

  const totalPrice = getTotalPrice();
  const hasItems = items.length > 0 || customBoxes.length > 0;
  const jarState = evaluateJarMinimum(items);
  const onlineDiscount = useOnlinePaymentDiscountParams();
  const { applies: freeShippingPromo } = useCartFreeShippingPromo();
  const { baseline, online, onlineSavings } = useCartOrderTotals(
    totalPrice,
    onlineDiscount,
    null,
    freeShippingPromo
  );

  if (!isMiniCartOpen) return null;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-40 bg-[#242424]/20 md:bg-[#242424]/10"
        aria-label="Sepeti kapat"
        onClick={closeMiniCart}
      />
      <div
        ref={cartRef}
        className="fixed inset-x-0 bottom-0 z-50 flex h-[90dvh] max-h-[90dvh] flex-col rounded-t-2xl border-t border-[#E8E2D8] bg-white md:inset-x-auto md:inset-y-0 md:right-0 md:h-auto md:max-h-[100dvh] md:w-full md:max-w-[min(100vw,460px)] md:rounded-none md:border-l md:border-t-0"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mini-cart-title"
      >
        <div className="flex shrink-0 justify-center pt-2 md:hidden" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-[#E8E2D8]" />
        </div>
        <header className="shrink-0 border-b border-[#E8E2D8] bg-white px-4 py-3 md:px-5 md:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="mini-cart-title" className="font-playfair text-xl font-semibold text-[#242424] md:text-2xl">
                Sepetim
              </h2>
              {totalItems > 0 && (
                <p className="mt-0.5 text-sm font-medium text-[#242424]/70">
                  {totalItems} ürün
                </p>
              )}
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeMiniCart}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#242424]/70 transition-colors hover:bg-[#F7F3E8] hover:text-[#35452E]"
              aria-label="Sepeti kapat"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
          {hasItems && (
            <FreeShippingProgressBar
              eligibleProductSubtotal={totalPrice}
              formatPrice={formatPrice}
              compact
              className="mt-3 border-0 bg-[#F7F3E8] px-3 py-2"
            />
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 md:px-5 md:py-4">
          {!hasItems ? (
            <div className="flex flex-col items-center px-2 py-12 text-center md:py-16">
              <ShoppingBag
                className="h-11 w-11 text-[#35452E]/30"
                strokeWidth={1.25}
                aria-hidden
              />
              <p className="mt-4 font-playfair text-xl font-semibold text-[#242424]">
                Sepetiniz henüz boş
              </p>
              <Link
                href="/urunlerimiz"
                onClick={closeMiniCart}
                className="mt-8 inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg bg-[#35452E] px-6 text-base font-semibold text-white transition-colors hover:bg-[#2a3724]"
              >
                Lezzetleri Keşfet
              </Link>
            </div>
          ) : (
            <div className="space-y-3 md:space-y-4">
              {customBoxes.map((box) => (
                <CartCustomBoxCard
                  key={box.id}
                  box={box}
                  compact
                  showBoxContents
                  priceClassName="retail-amount text-[15px]"
                  onRemove={() => removeCustomBox(box.id)}
                />
              ))}

              <ul className="space-y-0 divide-y divide-[#E8E2D8]">
                {items.map((item) => {
                  const itemPrice = item.product.price || 0;
                  const itemTotal = itemPrice * item.quantity;
                  const productHref = getProductDetailPath(item.product);

                  return (
                    <li key={item.product.id} className="flex gap-3 py-3 first:pt-0 last:pb-0 md:py-4">
                      <Link
                        href={productHref}
                        onClick={closeMiniCart}
                        className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#FAFAFA]"
                      >
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt=""
                            fill
                            sizes="80px"
                            className="object-contain p-1.5"
                          />
                        ) : isMarketProduct(item.product) ? (
                          <span className="flex h-full items-center justify-center p-1.5">
                            <WickerBasket slug={item.product.slug} color={item.product.swatch_color} />
                          </span>
                        ) : (
                          <span className="flex h-full items-center justify-center text-xs text-[#242424]/35">
                            —
                          </span>
                        )}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <Link
                          href={productHref}
                          onClick={closeMiniCart}
                          className="retail-product-name block break-words pr-6 text-sm leading-snug hover:text-[#35452E]"
                        >
                          {item.product.name}
                        </Link>
                        <p className="retail-amount mt-1 text-[15px]">
                          {formatPrice(itemTotal)} ₺
                        </p>
                        <div
                          className="mt-2.5 inline-flex items-center overflow-hidden rounded-lg border border-[#E8E2D8]"
                          aria-label="Adet"
                        >
                          <button
                            type="button"
                            onClick={() => decreaseQuantity(item.product.id)}
                            className="inline-flex h-9 w-9 items-center justify-center text-[#35452E] transition-colors hover:bg-[#F7F3E8]"
                            aria-label="Adeti azalt"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="min-w-[2.25rem] border-x border-[#E8E2D8] py-1 text-center text-sm font-semibold tabular-nums text-[#242424]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => increaseQuantity(item.product.id)}
                            className="inline-flex h-9 w-9 items-center justify-center bg-[#35452E] text-white transition-colors hover:bg-[#2a3724]"
                            aria-label="Adeti artır"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.product.id)}
                        className="-mr-1 shrink-0 self-start rounded-lg p-2 text-[#242424]/45 transition-colors hover:bg-[#F7F3E8] hover:text-red-700"
                        aria-label={`${item.product.name} ürününü sepetten kaldır`}
                      >
                        <X className="h-4 w-4" strokeWidth={2} />
                      </button>
                    </li>
                  );
                })}
              </ul>

              <CartUpsellSuggestions eligibleProductSubtotal={totalPrice} compact miniCart />
            </div>
          )}
        </div>

        {hasItems && (
          <footer className="sticky bottom-0 z-10 mt-auto shrink-0 border-t border-[#E8E2D8] bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(36,36,36,0.08)] md:px-5 md:py-4">
            <CartTotalsBreakdown
              productSubtotal={totalPrice}
              shippingFee={baseline.shippingFee}
              grandTotal={baseline.total}
              basketDiscount={baseline.basketDiscountAmount}
              formatPrice={formatPrice}
              dense
              premium
              drawer
              showOnlineHint={false}
              totalLabel="Toplam tutar"
            />
            {jarState.applies && jarState.progressLabel && (
              <div className="mt-3">
                <JarMinimumProgress
                  filled={jarState.filled}
                  label={jarState.progressLabel}
                  waived={jarState.waived}
                  compact
                />
              </div>
            )}
            {jarState.allowed ? (
              <Link
                href="/checkout"
                onClick={() => {
                  clearBuyNowSession();
                  closeMiniCart();
                }}
                className="btn-retail-buy mt-3 flex min-h-[48px] w-full items-center justify-center rounded-lg text-base transition-colors md:mt-4"
              >
                Sepeti Onayla
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  className="btn-retail-buy mt-3 flex min-h-[48px] w-full cursor-not-allowed items-center justify-center rounded-lg text-base opacity-50"
                >
                  Sepeti Onayla
                </button>
                <Link
                  href="/urunlerimiz"
                  onClick={() => closeMiniCart()}
                  className="btn-retail-add mt-2 flex min-h-[44px] w-full items-center justify-center rounded-lg text-sm transition-colors"
                >
                  Ürün Seçmeye Devam Et
                </Link>
              </>
            )}
            {onlineSavings > 0.005 && (
              <MiniCartOnlineAdvantage
                onlineSavings={onlineSavings}
                onlineGrandTotal={online.total}
                basketDiscount={baseline.basketDiscountAmount}
                formatAmount={formatPrice}
              />
            )}
            {jarState.allowed && (
              <button
                type="button"
                onClick={closeMiniCart}
                className="btn-retail-back mt-2 flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#E8E2D8] text-sm transition-colors hover:bg-[#F7F3E8]"
              >
                Alışverişe Devam Et
              </button>
            )}
            <div className="mt-2 flex justify-center md:mt-3">
              <CartWhatsAppSupport
                source="mini_cart"
                compact
                linkOnly
                linkLabel="WhatsApp sipariş desteği"
              />
            </div>
          </footer>
        )}
      </div>
    </>
  );
}