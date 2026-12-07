import { createClient } from '@supabase/supabase-js';
import { fetchCampaign995Packages } from '@/lib/campaign995/fetch-packages';
import { fetchCustomBoxSettings } from '@/lib/custom-box/server';
import { filterRetailStoreProducts } from '@/lib/products/retail-store';
import { RETAIL_SALES_CHANNEL } from '@/lib/products/retail-store';
import type { Product, ProductCategory } from '@/types/product';
import type { Campaign995PackageView } from '@/types/campaign995-package';
import type { CustomBoxSizeConfig } from '@/types/custom-box';
import {
  getHomeCategoryVitrineImage,
  HOME_CATEGORY_VITRINE_ORDER,
} from '@/lib/home/home-category-images';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function getSupabase() {
  if (!supabaseUrl || !supabaseKey) return null;
  return createClient(supabaseUrl, supabaseKey);
}

export type HomeCategoryCard = {
  slug: string;
  name: string;
  imageUrl: string | null;
};

export type HomeCatalogData = {
  featuredProducts: Product[];
  categories: HomeCategoryCard[];
  campaignPackages: Campaign995PackageView[];
  customBoxEnabled: boolean;
  customBoxSizes: CustomBoxSizeConfig[];
};

function buildCategoryCards(categories: ProductCategory[]): HomeCategoryCard[] {
  const bySlug = new Map(categories.map((c) => [c.slug, c]));

  const cards: HomeCategoryCard[] = [];
  for (const slug of HOME_CATEGORY_VITRINE_ORDER) {
    const cat = bySlug.get(slug);
    const imageUrl = getHomeCategoryVitrineImage(slug);
    if (!cat || !imageUrl) continue;
    cards.push({
      slug: cat.slug,
      name: cat.name,
      imageUrl,
    });
  }
  return cards;
}

export async function fetchHomeCatalogData(): Promise<HomeCatalogData> {
  const sb = getSupabase();
  let products: Product[] = [];
  let categories: ProductCategory[] = [];

  if (sb) {
    const [{ data: productRows, error: productsError }, { data: categoryRows, error: catError }] =
      await Promise.all([
        sb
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
        sb.from('categories').select('id, slug, name, sort_order').order('sort_order', {
          ascending: true,
        }),
      ]);

    if (!productsError && productRows) {
      products = filterRetailStoreProducts(productRows as Product[]);
    }
    if (!catError && categoryRows) {
      categories = categoryRows as ProductCategory[];
    }
  }

  const featuredProducts = products.slice(0, 8);
  const categoryCards = buildCategoryCards(categories);

  let campaignPackages: Campaign995PackageView[] = [];
  try {
    campaignPackages = (await fetchCampaign995Packages()).slice(0, 4);
  } catch (e) {
    console.error('[home] campaign packages', e);
  }

  let customBoxEnabled = false;
  let customBoxSizes: CustomBoxSizeConfig[] = [];
  try {
    const settings = await fetchCustomBoxSettings();
    customBoxEnabled = settings.isEnabled;
    customBoxSizes = settings.sizes.filter((s) => s.isEnabled).slice(0, 3);
  } catch (e) {
    console.error('[home] custom box settings', e);
  }

  return {
    featuredProducts,
    categories: categoryCards,
    campaignPackages,
    customBoxEnabled,
    customBoxSizes,
  };
}