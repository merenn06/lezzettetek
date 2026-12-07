'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatTurkishLira } from '@/lib/format/currency';
import type { OnlinePaymentDiscountParams } from '@/lib/payment/online-discount-settings';

type OnlinePaymentDiscountNoticeProps = {
  /** Sepet/özet tutarı; verilirse tasarruf gösterilir */
  productSubtotal?: number;
  savingsAmount?: number;
  className?: string;
  showSavings?: boolean;
};

export type OnlinePaymentDiscountConfig = {
  active: boolean;
  percent: number;
  maxAmount: number;
  minCartAmount: number;
  previewMode: boolean;
  marketingLine: string;
  discountParams: OnlinePaymentDiscountParams | null;
};

export function useOnlinePaymentDiscountConfig(): OnlinePaymentDiscountConfig {
  const [state, setState] = useState<OnlinePaymentDiscountConfig>({
    active: false,
    percent: 0,
    maxAmount: 100,
    minCartAmount: 0,
    previewMode: false,
    marketingLine: '',
    discountParams: null,
  });

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/payment/online-discount', { cache: 'no-store' });
        const data = await res.json();
        const active = data?.active === true;
        const percent = Number(data?.percent ?? 0);
        const maxAmount = Number(data?.maxAmount ?? 100);
        const minCartAmount = Number(data?.minCartAmount ?? 0);
        const discountParams: OnlinePaymentDiscountParams | null =
          active && percent > 0
            ? { percent, maxAmount, minCartAmount }
            : null;
        setState({
          active,
          percent,
          maxAmount,
          minCartAmount,
          previewMode: data?.previewMode === true,
          marketingLine: String(data?.marketingLine ?? ''),
          discountParams,
        });
      } catch {
        setState({
          active: false,
          percent: 0,
          maxAmount: 100,
          minCartAmount: 0,
          previewMode: false,
          marketingLine: '',
          discountParams: null,
        });
      }
    })();
  }, []);

  return state;
}

/** Stabil referans — useCartOrderTotals bağımlılığı için */
export function useOnlinePaymentDiscountParams(): OnlinePaymentDiscountParams | null {
  const { active, percent, maxAmount, minCartAmount } = useOnlinePaymentDiscountConfig();
  return useMemo(() => {
    if (!active || percent <= 0) return null;
    return { percent, maxAmount, minCartAmount };
  }, [active, percent, maxAmount, minCartAmount]);
}

export default function OnlinePaymentDiscountNotice({
  productSubtotal,
  savingsAmount,
  className = '',
  showSavings = false,
}: OnlinePaymentDiscountNoticeProps) {
  const { active, marketingLine, previewMode } = useOnlinePaymentDiscountConfig();

  if (!active || !marketingLine) return null;

  return (
    <div
      className={`rounded-lg border border-[#E8E2D8] bg-[#F5F0E6]/80 px-3 py-2 text-xs text-[#35452E] ${className}`}
    >
      <p className="font-semibold">
        {marketingLine}
        {previewMode && (
          <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
            Yerel önizleme
          </span>
        )}
      </p>
      {showSavings && typeof savingsAmount === 'number' && savingsAmount > 0.005 && (
        <p className="mt-0.5 text-[#242424]/85">
          Online kartla ödeyerek{' '}
          <span className="font-semibold text-[#2d6a2e]">
            {formatTurkishLira(savingsAmount)}
          </span>{' '}
          tasarruf edebilirsiniz.
        </p>
      )}
      {showSavings &&
        productSubtotal !== undefined &&
        (!savingsAmount || savingsAmount <= 0.005) && (
          <p className="mt-0.5 text-[#242424]/75">Ödeme adımında online kartı seçin.</p>
        )}
    </div>
  );
}