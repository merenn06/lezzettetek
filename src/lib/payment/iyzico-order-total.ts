import { computeOrderTotals } from '@/lib/shipping/order-totals';
import type { OnlinePaymentDiscountSettings } from '@/lib/payment/online-discount-settings';
import {
  resolveOnlinePaymentDiscountParams,
  resolveOnlinePaymentDiscountPercentForOrder,
} from '@/lib/payment/online-discount-settings';

export type IyzicoOrderTotalInput = {
  productSubtotal: number;
  boxSubtotal?: number;
  campaignCode?: string | null;
  order: {
    payment_method?: string | null;
    total_price?: number | null;
    online_payment_discount_percent?: number | null;
    online_payment_discount_amount?: number | null;
    campaign_code?: string | null;
  };
  onlineSettings: OnlinePaymentDiscountSettings;
};

export function computeIyzicoCheckoutTotals(input: IyzicoOrderTotalInput) {
  const subtotal = input.productSubtotal + (input.boxSubtotal ?? 0);
  const coupon = input.campaignCode ?? input.order.campaign_code ?? null;
  const snapPercent = resolveOnlinePaymentDiscountPercentForOrder(
    input.order,
    input.onlineSettings
  );
  const onlineDiscount =
    snapPercent > 0
      ? {
          percent: snapPercent,
          maxAmount: input.onlineSettings.maxDiscountAmount,
          minCartAmount: input.onlineSettings.minCartAmount,
        }
      : resolveOnlinePaymentDiscountParams('iyzico', input.onlineSettings);

  const snapAmount = input.order.online_payment_discount_amount;
  return computeOrderTotals({
    productSubtotal: subtotal,
    couponCode: coupon,
    isCod: false,
    paymentMethod: 'iyzico',
    onlinePaymentDiscount: onlineDiscount,
    onlinePaymentDiscountAmountOverride:
      snapAmount != null && Number.isFinite(Number(snapAmount))
        ? Number(snapAmount)
        : null,
  });
}

export function computeIyzicoPayableTotal(input: IyzicoOrderTotalInput): number {
  return computeIyzicoCheckoutTotals(input).total;
}

export function iyzicoTotalMatchesStoredOrder(
  storedTotal: number,
  computedTotal: number,
  tolerance = 0.02
): boolean {
  return Math.abs(Number(storedTotal) - computedTotal) <= tolerance;
}