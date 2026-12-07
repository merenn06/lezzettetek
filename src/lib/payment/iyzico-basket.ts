import { CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID } from '@/lib/custom-box/defaults';

export type OrderItemForIyzico = {
  id?: string;
  product_id?: string;
  quantity?: number;
  unit_price?: number;
  price?: number;
  line_type?: string | null;
  order_custom_box_id?: string | null;
  product_name?: string | null;
};

export function isCustomBoxOrderItem(item: OrderItemForIyzico): boolean {
  if (item.line_type === 'custom_box') return true;
  return String(item.product_id || '') === CUSTOM_BOX_PLACEHOLDER_PRODUCT_ID;
}

export function orderItemLineTotal(item: OrderItemForIyzico): number {
  return (
    Number(item.price || 0) ||
    Number(item.unit_price || 0) * Number(item.quantity || 1)
  );
}

export function splitOrderItemsForIyzico(items: OrderItemForIyzico[]): {
  productSubtotal: number;
  boxSubtotal: number;
} {
  let productSubtotal = 0;
  let boxSubtotal = 0;

  for (const item of items) {
    const lineTotal = orderItemLineTotal(item);
    if (isCustomBoxOrderItem(item)) {
      boxSubtotal += lineTotal;
    } else {
      productSubtotal += lineTotal;
    }
  }

  return { productSubtotal, boxSubtotal };
}

export function resolveIyzicoBasketItemId(item: OrderItemForIyzico): string {
  if (isCustomBoxOrderItem(item)) {
    const boxId = item.order_custom_box_id || item.id;
    if (boxId) return `box-${String(boxId).substring(0, 44)}`;
  }
  const productId = item.product_id || item.id || 'item';
  const rowId = item.id ? String(item.id).slice(0, 8) : '';
  const raw = rowId ? `${productId}-${rowId}` : String(productId);
  return raw.substring(0, 50);
}

export function resolveIyzicoBasketItemName(
  item: OrderItemForIyzico,
  productNames: Map<string, string>,
  boxLabels: Map<string, string>
): string {
  if (isCustomBoxOrderItem(item)) {
    const boxId = item.order_custom_box_id ? String(item.order_custom_box_id) : '';
    const label = boxId ? boxLabels.get(boxId) : null;
    if (label) return `Kendi Kutunu Oluştur – ${label}`;
    if (item.product_name) return String(item.product_name);
    return 'Özel Lezzet Kutusu';
  }
  const productId = item.product_id ? String(item.product_id) : '';
  return (
    (productId && productNames.get(productId)) ||
    (item.product_name ? String(item.product_name) : 'Ürün')
  );
}

export type IyzicoPhysicalBasketItem = {
  id: string;
  name: string;
  category1: string;
  category2: string;
  itemType: 'PHYSICAL';
  price: string;
};

export function buildIyzicoPhysicalBasketItems(
  items: OrderItemForIyzico[],
  productNames: Map<string, string>,
  boxLabels: Map<string, string>
): IyzicoPhysicalBasketItem[] {
  return items.map((item) => ({
    id: resolveIyzicoBasketItemId(item),
    name: resolveIyzicoBasketItemName(item, productNames, boxLabels),
    category1: 'Gıda',
    category2: isCustomBoxOrderItem(item) ? 'Özel Kutu' : 'Konserve',
    itemType: 'PHYSICAL' as const,
    price: orderItemLineTotal(item).toFixed(2),
  }));
}

export function assertUniqueIyzicoBasketIds(
  items: Array<{ id: string }>
): void {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) {
      throw new Error(`iyzico sepetinde mükerrer kalem kimliği: ${item.id}`);
    }
    seen.add(item.id);
  }
}