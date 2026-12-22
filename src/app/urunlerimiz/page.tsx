import type { Metadata } from 'next';
import { Suspense } from 'react';
import { createClient } from '@supabase/supabase-js';
import { fetchCustomBoxSettings } from '@/lib/custom-box/server';
import { applyRetailSinglePrices } from '@/lib/products/retail-single-price';
import { filterRetailStoreProducts, RETAIL_SALES_CHANNEL } from '@/lib/products/retail-store';
import type { Product, ProductCategory } from '@/types/product';
import UrunlerimizClient from './UrunlerimizClient';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Ürünlerimiz | Tek Lezzet',
  description:
    'Tek Lezzet kavanoz ürünleri: geleneksel lezzetler, güvenli ödeme ve Türkiye geneline kargo. Perakende satış ürünlerimizi keşfedin.',
};

const CATALOG_ERROR = 'Ürünleri alırken bir sorun oluştu. Lütfen daha sonra tekrar deneyin.';

function getCatalogClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return null;
  return createClient(supabaseUrl, supabaseKey);
}

async function fetchStoreCatalog(): Promise<{
  products: Product[];
  categories: ProductCategory[];
  error: string | null;
}> {
  const supabase = getCatalogClient();
  if (!supabase) {
    console.error(
      'Supabase client başlatılamadı. NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY (veya NEXT_PUBLIC_SUPABASE_ANON_KEY) kontrol edin.'
    );
    return { products: [], categories: [], error: CATALOG_ERROR };
  }

  const [{ data, error }, categoriesResult] = await Promise.all([
    supabase
      .from('products')
      .select(
        `
        *,
        category:categories (
          id,
          slug,
          name,
          sort_order
        )
      `
      )
      .eq('sales_channel', RETAIL_SALES_CHANNEL)
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('categories')
      .select('id, slug, name, sort_order')
      .order('sort_order', { ascending: true }),
  ]);

  if (error) {
    console.error('Supabase error:', error);
    return { products: [], categories: [], error: CATALOG_ERROR };
  }

  if (categoriesResult.error) {
    console.error('Supabase categories error:', categoriesResult.error);
  }

  return {
    products: applyRetailSinglePrices(filterRetailStoreProducts((data ?? []) as Product[])),
    categories: categoriesResult.error
      ? []
      : ((categoriesResult.data ?? []) as ProductCategory[]),
    error: null,
  };
}

async function fetchCustomBoxEnabled(): Promise<boolean> {
  try {
    const settings = await fetchCustomBoxSettings();
    return settings.isEnabled;
  } catch (err) {
    console.error('[urunlerimiz] custom box config', err);
    return false;
  }
}

export default async function UrunlerimizPage() {
  const [catalog, customBoxEnabled] = await Promise.all([
    fetchStoreCatalog(),
    fetchCustomBoxEnabled(),
  ]);

  return (
    <Suspense
      fallback={
        <div className="w-full bg-white min-h-[50vh] flex items-center justify-center text-gray-600">
          Ürünler yükleniyor...
        </div>
      }
    >
      <UrunlerimizClient
        initialProducts={catalog.products}
        initialCategories={catalog.categories}
        initialCustomBoxEnabled={customBoxEnabled}
        initialError={catalog.error}
      />
    </Suspense>
  );
}
