'use client';

import { formatTurkishLira } from '@/lib/format/currency';
import { BASKET_DISCOUNT_PERCENT } from '@/lib/shipping/basket-discount';

/** 6.000 TL üzeri sepette kazanılan ekstra indirim */
export function BasketDiscountNotice({ amount }: { amount: number }) {
  if (amount <= 0.005) return null;
  return (
    <p className="rounded-lg border border-[#1B4332] bg-[#E7F3EA] px-3 py-2 text-sm font-semibold leading-snug text-[#1B4332]">
      Ekstra %{BASKET_DISCOUNT_PERCENT} indirim kazandınız: {formatTurkishLira(amount)}
    </p>
  );
}

export function MiniCartOnlineAdvantage({
  onlineSavings,
  onlineGrandTotal,
  basketDiscount = 0,
  formatAmount,
}: {
  onlineSavings: number;
  basketDiscount?: number;
  onlineGrandTotal: number;
  formatAmount: (n: number) => string;
}) {
  return (
    <div className="mt-2 rounded-lg bg-[#1B4332] px-3 py-2.5 text-white">
      <p className="text-xs font-bold uppercase tracking-wide">Online kartla ödeme avantajı</p>
      <p className="mt-1 text-[15px] font-semibold leading-snug">
        Online kartla{' '}
        <span className="retail-amount-on-dark">{formatTurkishLira(onlineSavings)}</span> tasarruf
        edin
      </p>
      {basketDiscount > 0.005 && (
        <p className="text-[13px] leading-snug text-white/90">
          Ekstra indirimle birlikte toplam kazanç:{' '}
          <span className="retail-amount-on-dark">
            {formatTurkishLira(onlineSavings + basketDiscount)}
          </span>
        </p>
      )}
      <p className="text-[13px] leading-snug text-white/90">
        Kartla ödenecek tutar:{' '}
        <span className="retail-amount-on-dark-total">{formatAmount(onlineGrandTotal)} ₺</span>
      </p>
    </div>
  );
}

type CartTotalsBreakdownProps = {
  productSubtotal: number;
  shippingFee: number;
  grandTotal: number;
  /** 6.000 TL üzeri ekstra sepet indirimi */
  basketDiscount?: number;
  onlineGrandTotal?: number;
  onlineSavings?: number;
  showOnlineHint?: boolean;
  formatPrice?: (n: number) => string;
  dense?: boolean;
  /** Mini sepet: sade online ödeme bilgisi */
  premium?: boolean;
  /** Sepet sayfası: ürün toplamı etiketi + ayrı online tahmin */
  cartPage?: boolean;
  /** Sepet çekmecesi: fiyat rakamlarını büyüt */
  drawer?: boolean;
  totalLabel?: string;
};

export default function CartTotalsBreakdown({
  productSubtotal,
  shippingFee,
  grandTotal,
  basketDiscount = 0,
  onlineGrandTotal,
  onlineSavings = 0,
  showOnlineHint = true,
  formatPrice,
  dense = false,
  cartPage = false,
  drawer = false,
  totalLabel = 'Genel toplam',
}: CartTotalsBreakdownProps) {
  const fmt =
    formatPrice ??
    ((n: number) =>
      n.toLocaleString('tr-TR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }));

  const textSize = dense ? 'text-xs' : 'text-sm';

  return (
    <div className={`space-y-1.5 ${textSize} text-[#242424]/85`}>
      <div className="flex items-center justify-between gap-2">
        <span>{cartPage ? 'Ürün toplamı' : 'Ara toplam'}</span>
        <span
          className={
            drawer ? 'retail-amount text-[13px]' : 'retail-amount'
          }
        >
          {fmt(productSubtotal)} ₺
        </span>
      </div>
      {basketDiscount > 0.005 && (
        <div className="flex items-center justify-between gap-2">
          <span className="retail-discount">Ekstra sepet indirimi (%{BASKET_DISCOUNT_PERCENT})</span>
          <span className="retail-discount">- {fmt(basketDiscount)} ₺</span>
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <span>Kargo</span>
        <span
          className={
            drawer
              ? shippingFee > 0
                ? 'retail-amount text-[13px]'
                : 'retail-amount text-xs'
              : 'retail-amount'
          }
        >
          {shippingFee > 0 ? `${fmt(shippingFee)} ₺` : 'Ücretsiz'}
        </span>
      </div>
      <div
        className={`flex items-center justify-between gap-2 border-t border-[#E8E2D8] pt-2 ${
          dense ? 'text-sm' : 'text-base'
        }`}
      >
        <span className="font-bold text-[#242424]">{totalLabel}</span>
        <span
          className={
            drawer ? 'retail-amount-total text-[15px]' : 'retail-amount-total'
          }
        >
          {fmt(grandTotal)} ₺
        </span>
      </div>
      <BasketDiscountNotice amount={basketDiscount} />
      {showOnlineHint && onlineSavings > 0.005 && typeof onlineGrandTotal === 'number' && (
        <>
          {cartPage ? (
            <div className="mt-3 space-y-2 rounded-lg border border-[#1B4332] bg-[#E7F3EA] px-3 py-3 text-[#242424]">
              <p className="text-sm font-bold uppercase tracking-wide text-[#1B4332]">
                Online kartla ödeme avantajı
              </p>
              <p className="text-sm text-[#242424]">
                Tahmini tasarruf:{' '}
                <span className="retail-discount text-lg">{formatTurkishLira(onlineSavings)}</span>
              </p>
              {basketDiscount > 0.005 && (
                <p className="text-sm text-[#242424]">
                  Ekstra indirimle birlikte toplam kazanç:{' '}
                  <span className="retail-discount">
                    {formatTurkishLira(onlineSavings + basketDiscount)}
                  </span>
                </p>
              )}
              <p className="text-xs text-[#242424]/75">Online kartla tahmini toplam</p>
              <p className="retail-amount-total text-2xl">{fmt(onlineGrandTotal)} ₺</p>
              <p className="text-xs leading-snug text-[#242424]/70">
                İndirim, online kart seçildiğinde ürün tutarına uygulanır. Kargo ücreti değişmez.
              </p>
            </div>
          ) : (
            <MiniCartOnlineAdvantage
              onlineSavings={onlineSavings}
              onlineGrandTotal={onlineGrandTotal}
              basketDiscount={basketDiscount}
              formatAmount={fmt}
            />
          )}
        </>
      )}
    </div>
  );
}