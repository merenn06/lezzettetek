import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { isManavEnabled } from '@/lib/manav/is-manav-enabled';
import { MARKET_SALES_CHANNEL, normalizeMarketProduct } from '@/lib/manav/market-product';
import type { Product } from '@/types/product';

export const dynamic = 'force-dynamic';

/** Sepetteki manav ürünlerinin güncel fiyat, stok ve "bugün var" bilgisi. */
export async function GET() {
  if (!isManavEnabled()) return NextResponse.json({ success: true, products: [] });

  if (!supabase) {
    return NextResponse.json({ success: false, error: 'Veritabanı bağlantısı yok.' }, { status: 500 });
  }

  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('sales_channel', MARKET_SALES_CHANNEL)
    .eq('is_active', true);

  if (error) {
    console.error('[api/manav]', error);
    return NextResponse.json({ success: false, error: 'Ürünler alınamadı.' }, { status: 500 });
  }

  const products = ((data ?? []) as Product[]).map(normalizeMarketProduct).map((product) => ({
    id: product.id,
    price: product.price,
    stock: product.stock,
    is_active: true,
    is_available_today: product.is_available_today ?? null,
  }));

  return NextResponse.json({ success: true, products });
}
