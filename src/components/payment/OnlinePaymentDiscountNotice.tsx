'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatTurkishLira } from '@/lib/format/currency';
import { formatOnlinePaymentDiscountHighlight } from '@/lib/payment/online-discount-marketing';
import type { OnlinePaymentDiscountParams } from '@/lib/payment/online-discount-math';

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
  maxAmount: number | null;
  unlimitedMax: boolean;
  minCartAmount: number;
  previewMode: boolean;
  marketingLine: string;
  discountParams: OnlinePaymentDiscountParams | null;
};

const INACTIVE_CONFIG: OnlinePaymentDiscountConfig = {
  active: false,
  percent: 0,
  maxAmount: null,
  unlimitedMax: false,
  minCartAmount: 0,
  previewMode: false,
  marketingLine: '',
  discountParams: null,
};

export function useOnlinePaymentDiscountConfig(): OnlinePaymentDiscountConfig {
  const [state, setState] = useState<OnlinePaymentDiscountConfig>(INACTIVE_CONFIG);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/payment/online-discount', { cache: 'no-store' });
        const data = await res.json();
        const active = data?.active === true;
        const percent = Number(data?.percent ?? 0);
        const unlimitedMax = data?.unlimitedMax === true;
        const resolvedMax: number | null = !active
          ? null
          : unlimitedMax
            ? null
            : data?.maxAmount != null && Number.isFinite(Number(data.maxAmount))
              ? Number(data.maxAmount)
              : null;
        const minCartAmount = Number(data?.minCartAmount ?? 0);
        const discountParams: OnlinePaymentDiscountParams | null =
          active && percent > 0
            ? { percent, maxAmount: resolvedMax, minCartAmount }
            : null;
        setState({
          active,
          percent,
          maxAmount: resolvedMax,
          unlimitedMax,
          minCartAmount,
          previewMode: data?.previewMode === true,
          marketingLine: String(data?.marketingLine ?? ''),
          discountParams,
        });
      } catch {
        setState(INACTIVE_CONFIG);
      }
    })();
  }, []);

  return state;
}

/** Stabil referans — useCartOrderTotals bağımlılığı için */
export function useOnlinePaymentDiscountParams(): OnlinePaymentDiscountParams | null {
  const { discountParams } = useOnlinePaymentDiscountConfig();
  return useMemo(() => discountParams, [discountParams]);
}

export default function OnlinePaymentDiscountNotice({
  productSubtotal,
  savingsAmount,
  className = '',
  showSavings = false,
}: OnlinePaymentDiscountNoticeProps) {
  const { active, marketingLine, previewMode, percent } = useOnlinePaymentDiscountConfig();

  if (!active || !marketingLine) return null;

  const highlight = formatOnlinePaymentDiscountHighlight(percent);

  return (
    <div
      className={`rounded-lg border border-[#c5dcc0] bg-[#eef6ec] px-3 py-2.5 text-xs text-[#242424] ${className}`}
    >
      <p className="font-semibold text-[#2d6a2e]">
        {highlight}
        {previewMode && (
          <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
            Yerel önizleme
          </span>
        )}
      </p>
      <p className="mt-0.5 text-[#242424]/85">{marketingLine}</p>
      {showSavings && typeof savingsAmount === 'number' && savingsAmount > 0.005 && (
        <p className="mt-1 text-[#242424]/90">
          Online kartla ödeyerek{' '}
          <span className="text-sm font-bold text-[#2d6a2e]">
            {formatTurkishLira(savingsAmount)}
          </span>{' '}
          indirim kazanabilirsiniz.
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