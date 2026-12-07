'use client';

import { formatTurkishLira } from '@/lib/format/currency';

type CartTotalsBreakdownProps = {
  productSubtotal: number;
  shippingFee: number;
  grandTotal: number;
  onlineGrandTotal?: number;
  onlineSavings?: number;
  showOnlineHint?: boolean;
  formatPrice?: (n: number) => string;
  dense?: boolean;
  /** Mini sepet: sade online ödeme bilgisi */
  premium?: boolean;
  /** Sepet sayfası: ürün toplamı etiketi + ayrı online tahmin */
  cartPage?: boolean;
  totalLabel?: string;
};

export default function CartTotalsBreakdown({
  productSubtotal,
  shippingFee,
  grandTotal,
  onlineGrandTotal,
  onlineSavings = 0,
  showOnlineHint = true,
  formatPrice,
  dense = false,
  premium = false,
  cartPage = false,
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
        <span className="font-semibold text-[#242424]">{fmt(productSubtotal)} ₺</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span>Kargo</span>
        <span className="font-semibold text-[#242424]">
          {shippingFee > 0 ? `${fmt(shippingFee)} ₺` : 'Ücretsiz'}
        </span>
      </div>
      <div
        className={`flex items-center justify-between gap-2 border-t border-[#E8E2D8] pt-2 ${
          dense ? 'text-sm' : 'text-base'
        }`}
      >
        <span className="font-bold text-[#242424]">{totalLabel}</span>
        <span className="font-bold text-[#35452E]">{fmt(grandTotal)} ₺</span>
      </div>
      {showOnlineHint && onlineSavings > 0.005 && typeof onlineGrandTotal === 'number' && (
        <>
          {cartPage ? (
            <div className="mt-3 space-y-2 rounded-lg border border-[#E8E2D8] bg-white px-3 py-3 text-[#242424]">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#35452E]">
                Online ödeme avantajı
              </p>
              <p className="text-xs text-[#242424]/75">
                Tahmini tasarruf:{' '}
                <span className="text-sm font-bold text-[#35452E]">{formatTurkishLira(onlineSavings)}</span>
              </p>
              <p className="text-xs text-[#242424]/75">Online ödeme ile tahmini toplam</p>
              <p className="text-xl font-bold tabular-nums text-[#35452E]">{fmt(onlineGrandTotal)} ₺</p>
              <p className="text-[11px] leading-snug text-[#242424]/65">
                İndirim, ödeme yöntemi seçildiğinde uygulanır.
              </p>
            </div>
          ) : (
            <p
              className={
                premium
                  ? 'mt-1 rounded-lg bg-[#F7F3E8] px-2.5 py-1.5 text-[11px] leading-snug text-[#242424]'
                  : 'rounded-md border border-[#E8E2D8] bg-[#F0E5D5]/50 px-2.5 py-1.5 text-[11px] leading-snug text-[#242424]'
              }
            >
              {premium ? (
                <>
                  Online kartla ödeyerek{' '}
                  <span className="font-semibold text-[#35452E]">{formatTurkishLira(onlineSavings)}</span> tasarruf
                  edin (ödeme adımında).
                </>
              ) : (
                <>
                  Online kartla{' '}
                  <span className="font-semibold text-[#35452E]">{formatTurkishLira(onlineSavings)}</span>{' '}
                  kazanın — ödenecek:{' '}
                  <span className="font-semibold text-[#35452E]">{fmt(onlineGrandTotal)} ₺</span>
                </>
              )}
            </p>
          )}
        </>
      )}
    </div>
  );
}