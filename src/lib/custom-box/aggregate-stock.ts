import type { SupabaseClient } from '@supabase/supabase-js';
import type { ResolvedCustomBoxForOrder } from './resolve-order';
import type { OrderItemInput } from '@/lib/orders';

export function aggregateSourceProductDemand(
  items: OrderItemInput[],
  boxes: ResolvedCustomBoxForOrder[]
): Map<string, number> {
  const demand = new Map<string, number>();

  for (const item of items) {
    demand.set(item.product_id, (demand.get(item.product_id) || 0) + item.quantity);
  }

  for (const box of boxes) {
    for (const line of box.resolvedLines) {
      if (!line.sourceProductId) continue;
      demand.set(
        line.sourceProductId,
        (demand.get(line.sourceProductId) || 0) + line.quantity
      );
    }
  }

  return demand;
}

/** Sepet + tüm kutular için ortak kaynak (products.id) stok doğrulaması */
export async function validateAggregatedSourceStock(
  supabase: SupabaseClient,
  items: OrderItemInput[],
  boxes: ResolvedCustomBoxForOrder[]
): Promise<void> {
  const demand = aggregateSourceProductDemand(items, boxes);
  if (demand.size === 0) return;

  const productIds = [...demand.keys()];
  const { data: products, error } = await supabase
    .from('products')
    .select('id, name, stock')
    .in('id', productIds);

  if (error) {
    throw new Error('Birleşik stok doğrulaması yapılamadı.');
  }

  const stockById = new Map(
    (products ?? []).map((p) => [String(p.id), Number(p.stock ?? 0)])
  );

  for (const [productId, qty] of demand) {
    const name = products?.find((p) => p.id === productId)?.name ?? 'Ürün';
    const available = stockById.get(productId) ?? 0;
    if (qty > available) {
      throw new Error(
        `"${name}" için yeterli stok yok (talep: ${qty}, kalan: ${available}).`
      );
    }
  }
}