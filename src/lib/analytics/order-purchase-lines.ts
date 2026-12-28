import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '@/lib/custom-box/defaults';
import { isMarketProduct, MARKET_SALES_CHANNEL } from '@/lib/manav/market-product';
import type { Ga4PurchaseLineItem } from '@/lib/analytics/ga4-purchase';
import type { MetaPurchaseItemInput } from '@/lib/meta/purchase';
import type { ResolvedCustomBoxForOrder } from '@/lib/custom-box/resolve-order';

export type OrderBoxLineSnapshot = {
  source_product_id?: string | null;
  custom_box_product_id: string;
  display_name: string;
  quantity: number;
  unit_jar_price: number;
};

export type RetailOrderLineSnapshot = {
  product_id: string;
  product_name?: string | null;
  quantity: number;
  unit_price: number;
  line_type?: string | null;
  sales_channel?: string | null;
};

export function isRetailPurchaseOrderLine(line: {
  product_id: string;
  line_type?: string | null;
}): boolean {
  if (line.line_type === 'custom_box') return false;
  if (String(line.product_id) === CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID) return false;
  return Boolean(line.product_id);
}

function mergeMetaLines(items: MetaPurchaseItemInput[]): MetaPurchaseItemInput[] {
  const map = new Map<string, MetaPurchaseItemInput>();
  for (const item of items) {
    if (!item.product_id || item.quantity <= 0) continue;
    const unit = Number(item.unit_price ?? 0);
    const key = `${item.product_id}:${unit.toFixed(2)}`;
    const prev = map.get(key);
    if (prev) {
      prev.quantity += item.quantity;
    } else {
      map.set(key, {
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: unit,
      });
    }
  }
  return [...map.values()];
}

/** Meta / Merchant uyumu: kutuda `source_product_id` (products.id) öncelikli. */
export function buildMetaPurchaseItemsFromSnapshot(input: {
  retailLines: RetailOrderLineSnapshot[];
  boxLines: OrderBoxLineSnapshot[];
}): MetaPurchaseItemInput[] {
  const raw: MetaPurchaseItemInput[] = [];

  for (const line of input.retailLines) {
    if (!isRetailPurchaseOrderLine(line)) continue;
    raw.push({
      product_id: String(line.product_id),
      quantity: Number(line.quantity),
      unit_price: Number(line.unit_price),
    });
  }

  for (const line of input.boxLines) {
    const catalogId =
      line.source_product_id?.trim() || line.custom_box_product_id?.trim();
    if (!catalogId || line.quantity <= 0) continue;
    raw.push({
      product_id: catalogId,
      quantity: Number(line.quantity),
      unit_price: Number(line.unit_jar_price),
    });
  }

  return mergeMetaLines(raw);
}

export function buildGa4PurchaseLinesFromSnapshot(input: {
  retailLines: RetailOrderLineSnapshot[];
  boxLines: OrderBoxLineSnapshot[];
}): Ga4PurchaseLineItem[] {
  return buildMetaPurchaseItemsFromSnapshot(input).map((item) => {
    const retailLine = input.retailLines.find(
      (r) => r.product_id === item.product_id
    );
    const retailName = retailLine?.product_name;
    const boxName = input.boxLines.find(
      (b) =>
        (b.source_product_id && b.source_product_id === item.product_id) ||
        b.custom_box_product_id === item.product_id
    )?.display_name;
    return {
      productId: item.product_id,
      productName:
        retailName?.trim() || boxName?.trim() || String(item.product_id),
      quantity: item.quantity,
      unitPrice: Number(item.unit_price ?? 0),
      ...(retailLine && isMarketProduct(retailLine)
        ? { itemCategory: MARKET_SALES_CHANNEL }
        : {}),
    };
  });
}

export function buildMetaPurchaseItemsFromCheckout(
  retailItems: Array<{
    product_id: string;
    quantity: number;
    unit_price: number;
    product_name?: string;
  }>,
  resolvedBoxes: ResolvedCustomBoxForOrder[]
): MetaPurchaseItemInput[] {
  const boxLines: OrderBoxLineSnapshot[] = resolvedBoxes.flatMap((box) =>
    box.resolvedLines.map((line) => ({
      source_product_id: line.sourceProductId,
      custom_box_product_id: line.boxProductId,
      display_name: line.displayName,
      quantity: line.quantity,
      unit_jar_price: line.unitJarPrice,
    }))
  );

  return buildMetaPurchaseItemsFromSnapshot({
    retailLines: retailItems.map((item) => ({
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
    boxLines,
  });
}

export type Ga4PurchaseFinancialSnapshot = {
  shipping: number;
  couponDiscount: number;
  onlinePaymentDiscount: number;
};

export function resolveGa4PurchaseFinancials(order: {
  shipping_fee?: number | string | null;
  discount_amount?: number | string | null;
  online_payment_discount_amount?: number | string | null;
}): Ga4PurchaseFinancialSnapshot {
  const num = (v: unknown) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };
  return {
    shipping: num(order.shipping_fee),
    couponDiscount: num(order.discount_amount),
    onlinePaymentDiscount: num(order.online_payment_discount_amount),
  };
}