import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import type { Product } from '@/types/product';
import { getProductReviews } from '@/lib/reviews/actions';
import { generateProductSchema } from '@/lib/seo/productSchema';
import { MARKET_PATH, MARKET_SALES_CHANNEL } from '@/lib/manav/market-product';
import ProductDetailClient from './ProductDetailClient';
import { filterRetailStoreProducts, RETAIL_SALES_CHANNEL } from '@/lib/products/retail-store';
import { applyRetailSinglePrices } from '@/lib/products/retail-single-price';
import { pickCartUpsellProducts } from '@/lib/cart/suggest-upsell-products';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = supabaseUrl && supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : null;

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const { slug } = resolvedParams;

  if (!supabase) {
    return (
      <main className="min-h-screen bg-white py-12">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <p className="text-gray-700 mb-6">Ürün bilgisi alınamadı.</p>
          <Link
            href="/urunlerimiz"
            className="inline-flex items-center text-green-700 hover:text-green-800 transition-colors font-semibold"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Ürün listesine dön
          </Link>
        </div>
      </main>
    );
  }

  // Fetch product (only active products should be visible on website)
  const { data: productRow, error } = await supabase
    .from('products')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .eq('sales_channel', RETAIL_SALES_CHANNEL)
    .maybeSingle();

  if (error || !productRow) {
    // Manav ürünlerinin detay sayfası yok; adresleri pazar sayfasına gider.
    const { data: marketRow } = await supabase
      .from('products')
      .select('id')
      .eq('slug', slug)
      .eq('sales_channel', MARKET_SALES_CHANNEL)
      .maybeSingle();
    if (marketRow) redirect(MARKET_PATH);
    notFound();
  }

  let category: Product['category'] = null;
  if (productRow.category_id) {
    const { data: categoryRow } = await supabase
      .from('categories')
      .select('id, slug, name, sort_order')
      .eq('id', productRow.category_id)
      .maybeSingle();
    if (categoryRow) {
      category = categoryRow as Product['category'];
    }
  }

  const { data: catalogRows } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .eq('sales_channel', RETAIL_SALES_CHANNEL);

  const catalog = applyRetailSinglePrices(
    filterRetailStoreProducts((catalogRows ?? []) as Product[])
  );
  const priced = catalog.find((item) => item.id === productRow.id);
  const product = { ...(priced ?? productRow), category } as Product;
  const relatedProducts = pickCartUpsellProducts({
    catalog,
    cartProductIds: [product.id],
    remainingForFreeShipping: 0,
    freeShippingAlready: true,
    cartCategoryIds: product.category_id ? [product.category_id] : [],
    max: 4,
  });

  // Fetch reviews for schema
  const { reviews, stats } = await getProductReviews(product.id, 10);

  // Generate JSON-LD schema
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lezzettetek.com';
  const schema = generateProductSchema({
    product: product as Product,
    reviews,
    stats,
    baseUrl,
  });

  return (
    <>
      {/* JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <ProductDetailClient product={product} relatedProducts={relatedProducts} />
    </>
  );
}

