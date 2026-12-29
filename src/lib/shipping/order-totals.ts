import { calculateCouponDiscount, roundCurrency } from '@/lib/coupons';
import { calculateCodFee, calculateShipping } from '@/lib/shipping';
import { BASKET_DISCOUNT_PERCENT, calculateBasketDiscount } from '@/lib/shipping/basket-discount';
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
  /** Kayıtlı sipariş: sipariş anındaki kargo ücreti (kural değişse de aynı kalır) */
  shippingFeeOverride?: number | null;
  /** Kayıtlı sipariş: sipariş anındaki ekstra sepet indirimi */
  basketDiscountAmountOverride?: number | null;
};

export type OrderTotals = {
  productSubtotal: number;
  /** Ücretsiz kargo eşiğinin baktığı tutar: indirimlerden önceki ürün toplamı */
  shippingEligibleSubtotal: number;
  shippingFee: number;
  /** Kupon indirimi (yalnızca ürün toplamına) */
  discountAmount: number;
  discountPercent: number;
  normalizedCoupon: string | null;
  /** 6.000 TL üzeri ekstra sepet indirimi */
  basketDiscountAmount: number;
  basketDiscountPercent: number;
  onlinePaymentDiscountAmount: number;
  onlinePaymentDiscountPercent: number;
  /** Kupon + sepet + online indirimi */
  totalDiscountAmount: number;
  /** Tüm indirimler düşülmüş ürün toplamı (kargo hariç) */
  productAfterDiscounts: number;
  codFee: number;
  total: number;
};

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

function snapshotAmount(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(Number(value))) return null;
  return roundCurrency(Math.max(0, Number(value)));
}

/**
 * Sepet / ödeme / sipariş oluşturma için tek kaynak toplam hesabı.
 * İndirimler toplamsaldır: her biri aynı brüt ürün toplamından hesaplanır, kargoya uygulanmaz.
 * Ücretsiz kargo eşiği indirimlerden önceki ürün toplamına bakar.
 */
export function computeOrderTotals(input: ComputeOrderTotalsInput): OrderTotals {
  const { productSubtotal, couponCode, isCod = false, paymentMethod = null } = input;

  const subtotal = Math.max(0, roundCurrency(productSubtotal));
  const coupon = calculateCouponDiscount(subtotal, couponCode);

  const shippingFee =
    snapshotAmount(input.shippingFeeOverride) ??
    (input.freeShippingPromo ? 0 : calculateShipping(subtotal));
  const codFee = calculateCodFee(
    subtotal > 0 && (isCod || paymentMethod === 'kapida' || paymentMethod === 'cod')
  );

  const basketDiscountAmount =
    snapshotAmount(input.basketDiscountAmountOverride) ?? calculateBasketDiscount(subtotal);

  const onlineParams = resolveOnlineDiscountInput(input);
  const applyOnline = paymentMethod === 'iyzico' && onlineParams != null;
  const onlinePaymentDiscountAmount = applyOnline
    ? (snapshotAmount(input.onlinePaymentDiscountAmountOverride) ??
      calculateOnlinePaymentDiscountAmount(
        subtotal,
        onlineParams.percent,
        onlineParams.maxAmount,
        onlineParams.minCartAmount
      ))
    : 0;

  const totalDiscountAmount = roundCurrency(
    coupon.discountAmount + basketDiscountAmount + onlinePaymentDiscountAmount
  );
  const productAfterDiscounts = roundCurrency(Math.max(0, subtotal - totalDiscountAmount));

  return {
    productSubtotal: subtotal,
    shippingEligibleSubtotal: subtotal,
    shippingFee,
    discountAmount: coupon.discountAmount,
    discountPercent: coupon.discountPercent,
    normalizedCoupon: coupon.normalizedCoupon,
    basketDiscountAmount,
    basketDiscountPercent: basketDiscountAmount > 0 ? BASKET_DISCOUNT_PERCENT : 0,
    onlinePaymentDiscountAmount,
    onlinePaymentDiscountPercent: applyOnline ? onlineParams.percent : 0,
    totalDiscountAmount,
    productAfterDiscounts,
    codFee,
    total: roundCurrency(productAfterDiscounts + shippingFee + codFee),
  };
}
