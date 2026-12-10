import type { IyzicoBasketItem } from '@/lib/iyzico/types';
import { roundCurrency } from '@/lib/coupons';
import type { OrderTotals } from '@/lib/shipping/order-totals';
import {
  allocateIyzicoProductLinePrices,
  assertIyzicoBasketPricesPositive,
  sumBasketPrices,
} from '@/lib/payment/iyzico-basket-allocate';
import {
  assertUniqueIyzicoBasketIds,
  buildIyzicoPhysicalBasketItems,
  orderItemLineTotal,
  type OrderItemForIyzico,
} from '@/lib/payment/iyzico-basket';

export type BuildIyzicoCheckoutBasketInput = {
  orderItems: OrderItemForIyzico[];
  productNames: Map<string, string>;
  boxLabels: Map<string, string>;
  totals: OrderTotals;
  payableTotal: number;
};

export type IyzicoCheckoutBasketResult = {
  basketItems: IyzicoBasketItem[];
  basketSum: number;
  price: string;
  paidPrice: string;
};

/**
 * iyzico kuralları: tüm kalem fiyatları > 0; kalem toplamı = price = paidPrice.
 * İndirimler ürün satırlarına oransal yansıtılır (kargo hariç).
 */
export function buildIyzicoCheckoutBasket(
  input: BuildIyzicoCheckoutBasketInput
): IyzicoCheckoutBasketResult {
  const { totals, payableTotal } = input;
  const productAfterOnline = roundCurrency(
    totals.shippingEligibleSubtotal - totals.onlinePaymentDiscountAmount
  );

  const lineGross = input.orderItems.map((item) => orderItemLineTotal(item));
  const allocated = allocateIyzicoProductLinePrices({
    lineGross,
    productSubtotal: totals.productSubtotal,
    shippingEligibleSubtotal: totals.shippingEligibleSubtotal,
    productAfterOnline,
  });

  const physical = buildIyzicoPhysicalBasketItems(
    input.orderItems,
    input.productNames,
    input.boxLabels
  );

  if (physical.length !== allocated.length) {
    throw new Error('iyzico sepet: satır sayısı uyuşmuyor');
  }

  const basketItems: IyzicoBasketItem[] = physical.map((row, i) => ({
    ...row,
    price: allocated[i].toFixed(2),
  }));

  const shippingFee = roundCurrency(Math.max(0, totals.shippingFee));
  if (shippingFee > 0) {
    basketItems.push({
      id: 'shipping',
      name: 'Kargo Ücreti',
      category1: 'Hizmet',
      category2: 'Kargo',
      itemType: 'PHYSICAL',
      price: shippingFee.toFixed(2),
    });
  }

  assertIyzicoBasketPricesPositive(
    basketItems.map((b) => Number(b.price)),
    'iyzico ödeme sepeti'
  );
  assertUniqueIyzicoBasketIds(basketItems);

  const basketSum = sumBasketPrices(basketItems.map((b) => Number(b.price)));
  if (Math.abs(basketSum - payableTotal) > 0.02) {
    throw new Error(
      `iyzico sepet toplamı uyuşmuyor: sepet=${basketSum}, ödenecek=${payableTotal}`
    );
  }

  const priceStr = payableTotal.toFixed(2);
  return {
    basketItems,
    basketSum,
    price: priceStr,
    paidPrice: priceStr,
  };
}