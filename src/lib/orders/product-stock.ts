import type { SupabaseClient } from '@supabase/supabase-js';
import type { OrderItemInput } from '@/lib/orders';

export async function deductProductStockForOrderItems(
  supabase: SupabaseClient,
  items: OrderItemInput[]
): Promise<void> {
  for (const item of items) {
    const { data: product, error } = await supabase
      .from('products')
      .select('stock, name')
      .eq('id', item.product_id)
      .maybeSingle();

    if (error || !product) {
      throw new Error(`"${item.product_name}" stok doğrulaması başarısız.`);
    }

    const stock = Number(product.stock ?? 0);
    if (stock < item.quantity) {
      throw new Error(
        `"${product.name ?? item.product_name}" için yeterli stok yok (kalan: ${stock}).`
      );
    }

    const { data: updated, error: updErr } = await supabase
      .from('products')
      .update({ stock: stock - item.quantity })
      .eq('id', item.product_id)
      .eq('stock', stock)
      .select('id');

    if (updErr || !updated?.length) {
      throw new Error(
        `"${item.product_name}" stok düşümü başarısız (eşzamanlı sipariş olabilir).`
      );
    }
  }
}

export async function restoreProductStockForOrderItems(
  supabase: SupabaseClient,
  items: Array<{ product_id: string; quantity: number }>
): Promise<void> {
  for (const item of items) {
    if (!item.product_id || item.quantity <= 0) continue;
    const { data: product } = await supabase
      .from('products')
      .select('stock')
      .eq('id', item.product_id)
      .maybeSingle();
    const stock = Number(product?.stock ?? 0);
    await supabase
      .from('products')
      .update({ stock: stock + item.quantity })
      .eq('id', item.product_id);
  }
}