'use client';

import { useMemo } from 'react';
import { calculateOnlinePaymentDiscountAmount } from '@/lib/payment/online-discount-settings';
import { formatTurkishLira } from '@/lib/format/currency';
import { useOnlinePaymentDiscountConfig } from '@/components/payment/OnlinePaymentDiscountNotice';

type ProductDetailOnlinePaymentAdvantageProps = {
  /** Gösterilen kalem: ürün birim fiyatı × seçilen adet (kargo dahil değil) */
  lineSubtotal: number;
  className?: string;
};

export default function ProductDetailOnlinePaymentAdvantage({
  lineSubtotal,
  className = '',
}: ProductDetailOnlinePaymentAdvantageProps) {
  const { active, marketingLine, previewMode, maxAmount, percent, minCartAmount } =
    useOnlinePaymentDiscountConfig();

  const savings = useMemo(() => {
    if (!active || percent <= 0 || lineSubtotal <= 0) return 0;
    return calculateOnlinePaymentDiscountAmount(
      lineSubtotal,
      percent,
      maxAmount,
      minCartAmount
    );
  }, [active, percent, maxAmount, minCartAmount, lineSubtotal]);

  const payAmount = useMemo(
    () => Math.max(0, lineSubtotal - savings),
    [lineSubtotal, savings]
  );

  if (!active || percent <= 0 || lineSubtotal <= 0) return null;

  return (
    <div
      className={`rounded-lg bg-[#F7F3E8] px-4 py-3 text-[#242424] ${className}`}
    >
      <p className="text-base font-semibold text-[#35452E]">
        {marketingLine}
        {previewMode && (
          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
            Yerel önizleme
          </span>
        )}
      </p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-[#35452E]" aria-live="polite">
        {formatTurkishLira(payAmount)}
      </p>
      <p className="mt-1 text-sm text-[#242424]/90" aria-live="polite">
        Ürün tutarı için online kartla ödeyerek{' '}
        <span className="font-semibold text-[#35452E]">{formatTurkishLira(savings)}</span> tasarruf
        edin. Kargo ücreti ödeme adımında hesaplanır.
      </p>
    </div>
  );
}