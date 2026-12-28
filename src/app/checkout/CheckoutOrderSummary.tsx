'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import CartCustomBoxCard from '@/components/cart/CartCustomBoxCard';
import CartWhatsAppSupport from '@/components/whatsapp/CartWhatsAppSupport';
import { getProductDetailPath } from '@/lib/products/product-detail-path';
import type { StoredCustomBox } from '@/types/custom-box';
import { BasketDiscountNotice } from '@/components/cart/CartTotalsBreakdown';
import { freeShippingStatusMessage } from '@/lib/shipping';
import WickerBasket from '@/components/manav/WickerBasket';
import { isMarketProduct } from '@/lib/manav/market-product';
import type { Product } from '@/types/product';

type SummaryCartItem = {
  product: Product;
  quantity: number;
  imageUrl?: string | null;
};

export type CheckoutOrderSummaryProps = {
  formatPrice: (price: number) => string;
  subtotal: number;
  shipping: number;
  isCodPayment: boolean;
  codFee: number;
  total: number;
  discountAmount: number;
  basketDiscountAmount: number;
  basketDiscountPercent: number;
  totalDiscountAmount: number;
  onlinePaymentDiscountAmount?: number;
  onlinePaymentDiscountPercent?: number;
  couponInput: string;
  onCouponInputChange: (value: string) => void;
  onApplyCoupon: () => void;
  appliedCoupon: string | null;
  couponError: string | null;
  onClearCouponError: () => void;
  couponDiscountPercent: number;
  couponCodeLabel: string;
  isSubmitting: boolean;
  isIyzicoPayment: boolean;
  onSubmitClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  couponInputId: string;
  stickyOnDesktop?: boolean;
  stickyTop?: number;
  couponCodeForWhatsapp?: string | null;
  items: SummaryCartItem[];
  customBoxes: StoredCustomBox[];
  jarCheckoutMessage?: string | null;
  jarWaivedNotice?: string | null;
};

export default function CheckoutOrderSummary({
  formatPrice,
  subtotal,
  shipping,
  isCodPayment,
  codFee,
  total,
  discountAmount,
  basketDiscountAmount,
  basketDiscountPercent,
  totalDiscountAmount,
  onlinePaymentDiscountAmount = 0,
  onlinePaymentDiscountPercent = 0,
  couponInput,
  onCouponInputChange,
  onApplyCoupon,
  appliedCoupon,
  couponError,
  onClearCouponError,
  couponDiscountPercent,
  couponCodeLabel,
  isSubmitting,
  isIyzicoPayment,
  onSubmitClick,
  couponInputId,
  stickyOnDesktop = false,
  couponCodeForWhatsapp = null,
  items,
  customBoxes,
  jarCheckoutMessage = null,
  jarWaivedNotice = null,
}: CheckoutOrderSummaryProps) {
  const [couponOpen, setCouponOpen] = useState(Boolean(appliedCoupon));

  const submitLabel = isSubmitting
    ? 'Gönderiliyor...'
    : isIyzicoPayment
      ? 'Güvenli Ödemeye Geç'
      : 'Siparişi Tamamla';

  const productLines = (
    <>
      {customBoxes.map((box) => (
        <div key={box.id} className="border-b border-[#E8E2D8]/80 pb-2.5 last:border-b-0">
          <CartCustomBoxCard
            box={box}
            compact
            showBoxContents
            plain
            readOnly
            onRemove={() => {}}
          />
        </div>
      ))}
      {items.map((item) => (
        <CheckoutSummaryLine
          key={item.product.id}
          product={item.product}
          quantity={item.quantity}
          imageUrl={item.imageUrl}
          formatPrice={formatPrice}
          compact={stickyOnDesktop}
        />
      ))}
    </>
  );

  return (
    <aside
      className={`rounded-lg bg-[#F7F3E8] p-4 md:p-5 ${
        stickyOnDesktop ? 'lg:flex lg:h-full lg:max-h-full lg:w-full lg:min-h-0 lg:flex-col' : ''
      }`}
    >
      <h2 className="shrink-0 font-playfair text-xl font-semibold text-[#242424] md:text-2xl">
        Sipariş Özeti
      </h2>

      <div
        className={
          stickyOnDesktop
            ? 'mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-0.5'
            : 'mt-4 max-h-[min(280px,40vh)] space-y-3 overflow-y-auto overscroll-contain pr-0.5'
        }
      >
        {productLines}
      </div>

      <div
        className={`mt-4 shrink-0 space-y-2.5 border-t border-[#E8E2D8] pt-4 text-sm text-[#242424]/85 ${
          stickyOnDesktop ? 'lg:mt-3' : ''
        }`}
      >
        <Row label="Ürün toplamı" value={`${formatPrice(subtotal)} ₺`} />
        <Row label="Kargo" value={shipping > 0 ? `${formatPrice(shipping)} ₺` : 'Ücretsiz'} />
        <p className="text-xs font-semibold text-[#35452E]">
          {shipping > 0 ? freeShippingStatusMessage(subtotal) : 'Kargonuz ücretsiz!'}
        </p>
        {discountAmount > 0.005 && (
          <Row label="Kupon indirimi" value={`- ${formatPrice(discountAmount)} ₺`} emphasize />
        )}
        {basketDiscountAmount > 0.005 && (
          <Row
            label={`Ekstra sepet indirimi (%${basketDiscountPercent})`}
            value={`- ${formatPrice(basketDiscountAmount)} ₺`}
            emphasize
            accentGreen
          />
        )}
        {onlinePaymentDiscountAmount > 0.005 && (
          <Row
            label={`Online ödeme indirimi (%${onlinePaymentDiscountPercent})`}
            value={`- ${formatPrice(onlinePaymentDiscountAmount)} ₺`}
            emphasize
            accentGreen
          />
        )}
        {totalDiscountAmount > 0.005 && (
          <Row label="Toplam kazancınız" value={`${formatPrice(totalDiscountAmount)} ₺`} accentGreen />
        )}
        <BasketDiscountNotice amount={basketDiscountAmount} />
        {isCodPayment && codFee > 0 && (
          <Row label="Kapıda ödeme bedeli" value={`${formatPrice(codFee)} ₺`} />
        )}
        <div className="flex items-center justify-between gap-3 border-t border-[#E8E2D8] pt-4">
          <span className="text-base font-semibold text-[#242424]">Ödenecek tutar</span>
          <span className="retail-amount-total text-2xl md:text-[1.65rem]">
            {formatPrice(total)} ₺
          </span>
        </div>
      </div>

      <div className="mt-4 shrink-0 border-t border-[#E8E2D8] pt-4">
        <button
          type="button"
          onClick={() => setCouponOpen((o) => !o)}
          className="flex w-full min-h-[44px] items-center justify-between text-left text-sm font-semibold text-[#35452E]"
          aria-expanded={couponOpen}
        >
          İndirim kodunuz var mı?
          <span className="text-lg leading-none" aria-hidden>
            {couponOpen ? '−' : '+'}
          </span>
        </button>
        {couponOpen && (
          <div className="mt-3 space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id={couponInputId}
                type="text"
                value={couponInput}
                onChange={(e) => {
                  onCouponInputChange(e.target.value);
                  if (couponError) onClearCouponError();
                }}
                className="min-h-[48px] flex-1 rounded-lg border border-[#E8E2D8] bg-white px-3 text-sm focus:border-[#35452E] focus:outline-none focus:ring-2 focus:ring-[#35452E]/20"
                placeholder="Kupon kodu"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={onApplyCoupon}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-lg bg-[#242424] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#35452E]"
              >
                Uygula
              </button>
            </div>
            {appliedCoupon && (
              <p className="text-xs text-[#35452E]">
                Kupon uygulandı: {couponCodeLabel} (%{couponDiscountPercent})
              </p>
            )}
            {couponError && <p className="text-sm text-red-600">{couponError}</p>}
          </div>
        )}
      </div>

      <div className="mt-3 shrink-0">
        <CartWhatsAppSupport source="checkout" couponCode={couponCodeForWhatsapp} linkOnly />
      </div>

      <div className="mt-5 shrink-0 space-y-2.5">
        {jarCheckoutMessage && (
          <p className="text-sm font-semibold leading-snug text-[#111111]">{jarCheckoutMessage}</p>
        )}
        {jarWaivedNotice && (
          <p className="text-sm font-medium leading-snug text-[#35452E]">{jarWaivedNotice}</p>
        )}
        <button
          type="submit"
          form="checkout-form"
          onClick={onSubmitClick}
          disabled={isSubmitting || Boolean(jarCheckoutMessage)}
          className="btn-retail-buy flex min-h-[48px] w-full items-center justify-center rounded-lg text-base transition-colors disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitLabel}
        </button>
        <Link
          href="/cart"
          className="btn-retail-back flex min-h-[48px] w-full items-center justify-center rounded-lg border border-[#E8E2D8] text-center text-sm transition-colors hover:bg-white/90"
        >
          Sepete Geri Dön
        </Link>
      </div>
    </aside>
  );
}

function CheckoutSummaryLine({
  product,
  quantity,
  imageUrl,
  formatPrice,
  compact,
}: {
  product: Product;
  quantity: number;
  imageUrl?: string | null;
  formatPrice: (n: number) => string;
  compact?: boolean;
}) {
  const src = imageUrl || product.image_url;
  const unit = product.price || 0;

  return (
    <div className={`flex ${compact ? 'gap-2.5 pb-2.5 last:pb-0' : 'gap-3 pb-3 last:pb-0'}`}>
      <Link
        href={getProductDetailPath(product)}
        className={`relative shrink-0 overflow-hidden rounded-lg bg-white ${
          compact ? 'h-12 w-12' : 'h-14 w-14'
        }`}
      >
        {src ? (
          <Image
            src={src}
            alt=""
            fill
            sizes={compact ? '48px' : '56px'}
            className="object-contain p-0.5"
          />
        ) : isMarketProduct(product) ? (
          <span className="flex h-full items-center justify-center p-1.5">
            <WickerBasket slug={product.slug} color={product.swatch_color} />
          </span>
        ) : (
          <span className="flex h-full items-center justify-center text-[10px] text-[#242424]/40">—</span>
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <p
          className={`retail-product-name leading-snug ${
            compact ? 'line-clamp-2 text-[13px]' : 'line-clamp-3 text-sm'
          }`}
        >
          {product.name}
        </p>
        <div className="mt-0.5 flex items-baseline justify-between gap-2 text-xs text-[#242424]/75">
          <span>Adet: {quantity}</span>
          <span className="retail-amount text-sm">
            {formatPrice(unit * quantity)} ₺
          </span>
        </div>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
  accentGreen,
}: {
  label: string;
  value: string;
  emphasize?: boolean;
  accentGreen?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className={accentGreen ? 'retail-discount' : undefined}>{label}</span>
      <span
        className={accentGreen ? 'retail-discount' : 'retail-amount'}
      >
        {value}
      </span>
    </div>
  );
}