'use client';

import { useMemo } from 'react';
import type { OnlinePaymentDiscountParams } from '@/lib/payment/online-discount-math';
import {
  computeOrderTotals,
  estimateOnlinePaymentSavings,
  type OrderTotals,
} from '@/lib/shipping/order-totals';

export type CartOrderTotalsView = {
  /** Kargo dahil; online indirim yok (sepet önizlemesi) */
  baseline: OrderTotals;
  /** Online kart ile ödenecek alternatif toplam */
  online: OrderTotals;
  onlineSavings: number;
  productSubtotal: number;
};

export function buildCartOrderTotals(
  productSubtotal: number,
  onlineDiscount: OnlinePaymentDiscountParams | null,
  couponCode?: string | null,
  freeShippingPromo = false
): CartOrderTotalsView {
  const baseline = computeOrderTotals({
    productSubtotal,
    couponCode,
    paymentMethod: null,
    freeShippingPromo,
  });
  const online = computeOrderTotals({
    productSubtotal,
    couponCode,
    paymentMethod: 'iyzico',
    onlinePaymentDiscount: onlineDiscount,
    freeShippingPromo,
  });
  const onlineSavings = estimateOnlinePaymentSavings(
    productSubtotal,
    onlineDiscount,
    couponCode
  );
  return {
    baseline,
    online,
    onlineSavings,
    productSubtotal,
  };
}

/** @deprecated — yüzde + varsayılan cap; yeni kodda OnlinePaymentDiscountParams kullanın */
export function buildCartOrderTotalsLegacyPercent(
  productSubtotal: number,
  onlineDiscountPercent: number,
  couponCode?: string | null
): CartOrderTotalsView {
  const onlineDiscount: OnlinePaymentDiscountParams | null =
    onlineDiscountPercent > 0
      ? { percent: onlineDiscountPercent, maxAmount: 100, minCartAmount: 0 }
      : null;
  return buildCartOrderTotals(productSubtotal, onlineDiscount, couponCode);
}

export function useCartOrderTotals(
  productSubtotal: number,
  onlineDiscount: OnlinePaymentDiscountParams | null,
  couponCode?: string | null,
  freeShippingPromo = false
): CartOrderTotalsView {
  return useMemo(
    () => buildCartOrderTotals(productSubtotal, onlineDiscount, couponCode, freeShippingPromo),
    [productSubtotal, onlineDiscount, couponCode, freeShippingPromo]
  );
}