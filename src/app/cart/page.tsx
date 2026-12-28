'use client';

import { useCart } from '@/contexts/CartContext';
import { useCartFreeShippingPromo } from '@/contexts/FreeShippingPromoContext';
import { useSiteChrome } from '@/contexts/SiteChromeContext';
import Link from 'next/link';
import { ShoppingBag } from 'lucide-react';
import { getProductDetailPath } from '@/lib/products/product-detail-path';
import FreeShippingProgressBar from '@/components/cart/FreeShippingProgressBar';
import CartUpsellSuggestions from '@/components/cart/CartUpsellSuggestions';
import CartCustomBoxCard from '@/components/cart/CartCustomBoxCard';
import CartLineItem from '@/components/cart/CartLineItem';
import CartOrderSummaryPanel from '@/components/cart/CartOrderSummaryPanel';
import CartMobileCheckoutBar from '@/components/cart/CartMobileCheckoutBar';
import { useOnlinePaymentDiscountParams } from '@/components/payment/OnlinePaymentDiscountNotice';
import { useCartOrderTotals } from '@/lib/cart/use-cart-order-totals';
import { evaluateJarMinimum } from '@/lib/cart/minimum-jars';
import { useSiteHeaderOffset } from '@/components/urunlerimiz/product-detail/useSiteHeaderOffset';

export default function CartPage() {
  const {
    items,
    customBoxes,
    removeItem,
    removeCustomBox,
    increaseQuantity,
    decreaseQuantity,
    getTotalPrice,
    getTotalItems,
    isMiniCartOpen,
  } = useCart();

  const { mobileNavOpen, authModalOpen, modalSuppressCount } = useSiteChrome();

  const headerOffset = useSiteHeaderOffset();
  const stickyTop = headerOffset > 0 ? headerOffset + 12 : undefined;

  const formatPrice = (price: number) =>
    price.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const jarState = evaluateJarMinimum(items);

  const subtotal = getTotalPrice();
  const totalItems = getTotalItems();
  const onlineDiscount = useOnlinePaymentDiscountParams();
  const { applies: freeShippingPromo } = useCartFreeShippingPromo();
  const { baseline, online, onlineSavings } = useCartOrderTotals(
    subtotal,
    onlineDiscount,
    null,
    freeShippingPromo
  );

  const hasItems = items.length > 0 || customBoxes.length > 0;

  const showMobileCheckoutBar =
    hasItems && !isMiniCartOpen && !mobileNavOpen && !authModalOpen && modalSuppressCount === 0;

  return (
    <div
      className={`min-h-screen overflow-x-hidden bg-white pt-6 md:pt-8 ${
        showMobileCheckoutBar
          ? jarState.allowed
            ? 'pb-36 md:pb-16'
            : 'pb-52 md:pb-16'
          : 'pb-14 md:pb-16'
      }`}
    >
      <div className="mx-auto w-full min-w-0 max-w-[1440px] px-4 md:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[#242424] md:mb-6">
          <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 leading-relaxed">
            <li>
              <Link href="/" className="transition-colors hover:text-[#35452E]">
                Ana Sayfa
              </Link>
            </li>
            <li aria-hidden className="text-[#242424]/40">
              /
            </li>
            <li className="font-medium text-[#35452E]" aria-current="page">
              Sepetim
            </li>
          </ol>
        </nav>

        <header className="mb-5 md:mb-6">
          <h1 className="font-playfair text-[1.75rem] font-semibold text-[#242424] md:text-4xl">
            Alışveriş Sepetim
            {hasItems && (
              <span className="ml-2 font-sans text-base font-semibold text-[#35452E] md:text-xl">
                ({totalItems} ürün)
              </span>
            )}
          </h1>
        </header>

        {!hasItems ? (
          <div className="flex flex-col items-center py-16 text-center md:py-20">
            <ShoppingBag className="h-14 w-14 text-[#35452E]/35" strokeWidth={1.25} aria-hidden />
            <p className="mt-4 font-playfair text-xl font-semibold text-[#242424] md:text-2xl">
              Sepetiniz henüz boş
            </p>
            <p className="mt-2 max-w-sm text-sm text-[#242424]/75">
              Beğendiğiniz ürünleri sepete ekleyerek burada görebilirsiniz.
            </p>
            <Link
              href="/urunlerimiz"
              className="mt-8 inline-flex min-h-[48px] w-full max-w-xs items-center justify-center rounded-lg bg-[#35452E] px-6 text-base font-semibold text-white transition-colors hover:bg-[#2a3724]"
            >
              Alışverişe Başla
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,65%)_minmax(280px,35%)] lg:items-start lg:gap-10">
              <div className="min-w-0">
                <div className="mb-4 lg:hidden">
                  <FreeShippingProgressBar
                    eligibleProductSubtotal={subtotal}
                    formatPrice={formatPrice}
                    className="border border-[#E8E2D8] bg-[#F7F3E8]"
                  />
                </div>

                <Link
                  href="/urunlerimiz"
                  className="mb-4 inline-flex items-center text-sm font-medium text-[#35452E] underline decoration-[#35452E]/30 underline-offset-2 transition-colors hover:text-[#2a3724]"
                >
                  ← Alışverişe devam et
                </Link>

                <div className="space-y-0">
                  {customBoxes.map((box) => (
                    <div key={box.id} className="border-b border-[#E8E2D8] py-4 first:pt-0">
                      <CartCustomBoxCard
                        box={box}
                        showBoxContents
                        plain
                        onRemove={() => removeCustomBox(box.id)}
                      />
                    </div>
                  ))}

                  {items.map((item) => (
                    <CartLineItem
                      key={item.product.id}
                      product={item.product}
                      quantity={item.quantity}
                      imageUrl={item.imageUrl}
                      productHref={getProductDetailPath(item.product)}
                      formatPrice={formatPrice}
                      onDecrease={() => decreaseQuantity(item.product.id)}
                      onIncrease={() => increaseQuantity(item.product.id)}
                      onRemove={() => removeItem(item.product.id)}
                    />
                  ))}
                </div>

                <CartUpsellSuggestions eligibleProductSubtotal={subtotal} cartPage />

                <div className="mt-6 lg:hidden">
                  <CartOrderSummaryPanel
                    subtotal={subtotal}
                    shippingFee={baseline.shippingFee}
                    grandTotal={baseline.total}
                    basketDiscount={baseline.basketDiscountAmount}
                    onlineGrandTotal={online.total}
                    onlineSavings={onlineSavings}
                    formatPrice={formatPrice}
                    showFreeShippingBar={false}
                    showCheckoutCta={false}
                    showJarProgress={!showMobileCheckoutBar}
                    jarState={jarState}
                  />
                </div>
              </div>

              <aside
                className="hidden lg:sticky lg:block lg:self-start"
                style={stickyTop !== undefined ? { top: stickyTop } : undefined}
              >
                <CartOrderSummaryPanel
                  subtotal={subtotal}
                  shippingFee={baseline.shippingFee}
                  grandTotal={baseline.total}
                  basketDiscount={baseline.basketDiscountAmount}
                  onlineGrandTotal={online.total}
                  onlineSavings={onlineSavings}
                  formatPrice={formatPrice}
                  jarState={jarState}
                />
              </aside>
            </div>
          </>
        )}
      </div>

      <CartMobileCheckoutBar
        grandTotal={baseline.total}
        freeShipping={baseline.shippingFee === 0}
        formatPrice={formatPrice}
        jarState={jarState}
        visible={showMobileCheckoutBar}
      />
    </div>
  );
}