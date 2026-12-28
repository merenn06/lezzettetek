import { calculateCouponDiscount, roundCurrency } from '@/lib/coupons';
import { calculateCodFee, calculateShipping } from '@/lib/shipping';
import {
  calculateOnlinePaymentDiscountAmount,
  DEFAULT_ONLINE_PAYMENT_DISCOUNT,
  type OnlinePaymentDiscountParams,
} from '@/lib/payment/online-discount-math';

export type PaymentMethodForTotals = 'iyzico' | 'havale' | 'kapida' | 'cod' | null;

export type ComputeOrderTotalsInput = {
  /** Ürün satır toplamı (kutu indirimi sonrası dahil) */
  productSubtotal: number;
  couponCode?: string | null;
  isCod?: boolean;
  paymentMethod?: PaymentMethodForTotals;
  /** Sunucu ayarından gelen; yalnızca iyzico + aktif canlıda uygulanır */
  onlinePaymentDiscount?: OnlinePaymentDiscountParams | null;
  /** Geriye uyumluluk — max 100, min 0 varsayılan */
  onlinePaymentDiscountPercent?: number;
  /** Sipariş snapshot; iyzico yeniden hesaplamada kullanılır */
  onlinePaymentDiscountAmountOverride?: number | null;
  /** Kampanya bu sepette geçerliyse kargo 0 (bkz. resolveFreeShippingPromoCart) */
  freeShippingPromo?: boolean;
};

export type OrderTotals = {
  productSubtotal: number;
  /** Kupon sonrası ürün toplamı — ücretsiz kargo eşiği (online indirim öncesi) */
  shippingEligibleSubtotal: number;
  shippingFee: number;
  /** Kupon indirimi (ürün+kargo kupon modeli — geri uyumluluk) */
  discountAmount: number;
  discountPercent: number;
  normalizedCoupon: string | null;
  onlinePaymentDiscountAmount: number;
  onlinePaymentDiscountPercent: number;
  codFee: number;
  total: number;
};

function computeLegacyCouponTotal(
  safeSubtotal: number,
  shippingFee: number,
  couponCode: string | null | undefined,
  codFee: number
): { discountAmount: number; discountPercent: number; total: number; normalizedCoupon: string | null } {
  const grossBeforeOrderDiscount = roundCurrency(safeSubtotal + shippingFee);
  const orderCoupon = calculateCouponDiscount(grossBeforeOrderDiscount, couponCode);
  return {
    discountAmount: orderCoupon.discountAmount,
    discountPercent: orderCoupon.discountPercent,
    total: roundCurrency(orderCoupon.totalAfterDiscount + codFee),
    normalizedCoupon: orderCoupon.normalizedCoupon,
  };
}

/**
 * Sepet / ödeme / sipariş oluşturma için tek kaynak toplam hesabı.
 * Ücretsiz kargo: kupon sonrası ürün toplamına göre (online % indirim öncesi).
 * Online ödeme indirimi: yalnızca iyzico; yalnızca ürün toplamına (kargo hariç).
 */
function resolveOnlineDiscountInput(
  input: ComputeOrderTotalsInput
): OnlinePaymentDiscountParams | null {
  if (input.onlinePaymentDiscount && input.onlinePaymentDiscount.percent > 0) {
    return input.onlinePaymentDiscount;
  }
  const legacyPct = input.onlinePaymentDiscountPercent ?? 0;
  if (legacyPct > 0) {
    return {
      percent: legacyPct,
      maxAmount: DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount,
      minCartAmount: DEFAULT_ONLINE_PAYMENT_DISCOUNT.minCartAmount,
    };
  }
  return null;
}

export function computeOrderTotals(input: ComputeOrderTotalsInput): OrderTotals {
  const {
    productSubtotal,
    couponCode,
    isCod = false,
    paymentMethod = null,
    onlinePaymentDiscountAmountOverride = null,
  } = input;

  const safeSubtotal = Math.max(0, roundCurrency(productSubtotal));
  const productCoupon = calculateCouponDiscount(safeSubtotal, couponCode);
  const shippingEligibleSubtotal = productCoupon.totalAfterDiscount;
  const shippingFee = input.freeShippingPromo ? 0 : calculateShipping(shippingEligibleSubtotal);
  const codFee = calculateCodFee(isCod);

  const onlineParams = resolveOnlineDiscountInput(input);
  const applyOnline = paymentMethod === 'iyzico' && onlineParams != null;

  let onlinePaymentDiscountAmount = 0;
  if (applyOnline && onlineParams) {
    if (
      onlinePaymentDiscountAmountOverride != null &&
      Number.isFinite(Number(onlinePaymentDiscountAmountOverride))
    ) {
      onlinePaymentDiscountAmount = roundCurrency(
        Math.max(0, Number(onlinePaymentDiscountAmountOverride))
      );
    } else {
      onlinePaymentDiscountAmount = calculateOnlinePaymentDiscountAmount(
        shippingEligibleSubtotal,
        onlineParams.percent,
        onlineParams.maxAmount,
        onlineParams.minCartAmount
      );
    }
  }

  const productAfterOnline = roundCurrency(
    shippingEligibleSubtotal - onlinePaymentDiscountAmount
  );

  let discountAmount: number;
  let discountPercent: number;
  let normalizedCoupon: string | null;
  let total: number;

  if (applyOnline) {
    const legacy = computeLegacyCouponTotal(safeSubtotal, shippingFee, couponCode, codFee);
    discountAmount = legacy.discountAmount;
    discountPercent = legacy.discountPercent;
    normalizedCoupon = legacy.normalizedCoupon;
    total = roundCurrency(productAfterOnline + shippingFee + codFee);
  } else {
    const legacy = computeLegacyCouponTotal(safeSubtotal, shippingFee, couponCode, codFee);
    discountAmount = legacy.discountAmount;
    discountPercent = legacy.discountPercent;
    normalizedCoupon = legacy.normalizedCoupon;
    total = legacy.total;
  }

  return {
    productSubtotal: safeSubtotal,
    shippingEligibleSubtotal,
    shippingFee,
    discountAmount,
    discountPercent,
    normalizedCoupon,
    onlinePaymentDiscountAmount,
    onlinePaymentDiscountPercent: applyOnline && onlineParams ? onlineParams.percent : 0,
    codFee,
    total,
  };
}

/** Sepette gösterilecek potansiyel online indirim (henüz ödeme seçilmeden). */
export function estimateOnlinePaymentSavings(
  productSubtotal: number,
  discount: OnlinePaymentDiscountParams | null,
  couponCode?: string | null
): number {
  if (!discount || discount.percent <= 0) return 0;
  const productCoupon = calculateCouponDiscount(
    Math.max(0, roundCurrency(productSubtotal)),
    couponCode
  );
  return calculateOnlinePaymentDiscountAmount(
    productCoupon.totalAfterDiscount,
    discount.percent,
    discount.maxAmount,
    discount.minCartAmount
  );
}