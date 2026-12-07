import { resolveRetailProductGramaj } from './retail-jar-catalog';
import { isPurchasableForBoxCapacity, normalizeTieredBoxPrices } from './size-pricing';
import { RETAIL_SALES_CHANNEL } from '@/lib/products/retail-store';
import type { Product, ProductCategory } from '@/types/product';
import type { CustomBoxCatalogProduct, CustomBoxStorefrontCatalog } from '@/types/custom-box';
import type { SupabaseClient } from '@supabase/supabase-js';

export type CustomBoxProductRole = 'jar' | 'fresh_addon';

type CustomBoxProductRow = {
  id: string;
  source_product_id: string | null;
  is_enabled: boolean;
  sort_order: number;
  unit_jar_price: number | null;
  price_3?: number | null;
  price_6?: number | null;
  price_12?: number | null;
  target_net_amount?: number | null;
  allowed_capacities: number[] | null;
  product_role: CustomBoxProductRole | null;
  counts_toward_box_capacity: boolean | null;
  gramaj: string | null;
};

type SourceProductRow = Pick<
  Product,
  | 'id'
  | 'name'
  | 'slug'
  | 'price'
  | 'stock'
  | 'image_url'
  | 'image_url_2'
  | 'description'
  | 'unit_price_text'
  | 'is_active'
  | 'sales_channel'
> & {
  content?: string | null;
  category?: ProductCategory | null;
};

const SOURCE_SELECT = `
  id,
  name,
  slug,
  price,
  stock,
  image_url,
  image_url_2,
  description,
  unit_price_text,
  is_active,
  sales_channel,
  category:categories (
    id,
    slug,
    name,
    sort_order
  )
`;

function normalizeSourceProduct(raw: Record<string, unknown>): SourceProductRow | null {
  if (!raw?.id) return null;
  let category: ProductCategory | null = null;
  const catField = raw.category;
  if (catField && typeof catField === 'object' && !Array.isArray(catField)) {
    category = catField as ProductCategory;
  } else if (Array.isArray(catField) && catField[0]) {
    category = catField[0] as ProductCategory;
  }
  return { ...(raw as SourceProductRow), category };
}

function mapRowToCatalogProduct(
  row: CustomBoxProductRow,
  source: SourceProductRow | null
): CustomBoxCatalogProduct | null {
  if (!source || source.is_active === false) return null;

  const role: CustomBoxProductRole =
    row.product_role === 'fresh_addon' ? 'fresh_addon' : 'jar';
  const countsToward =
    role === 'fresh_addon'
      ? false
      : row.counts_toward_box_capacity !== false;

  const allowed =
    role === 'fresh_addon'
      ? []
      : row.allowed_capacities && row.allowed_capacities.length > 0
        ? row.allowed_capacities
        : [3, 6, 12];

  const tierColumnsPresent = true;

  const priceByCapacity = normalizeTieredBoxPrices({
    priceByCapacity: {
      3: row.price_3 != null ? Number(row.price_3) : null,
      6: row.price_6 != null ? Number(row.price_6) : null,
      12: row.price_12 != null ? Number(row.price_12) : null,
    },
    unitJarPrice:
      row.unit_jar_price != null && Number.isFinite(Number(row.unit_jar_price))
        ? Number(row.unit_jar_price)
        : null,
    tierColumnsPresent,
  });

  const retailPrice =
    typeof source.price === 'number' && Number.isFinite(source.price) ? source.price : null;

  let unitJarPrice: number | null = null;
  if (role === 'fresh_addon') {
    unitJarPrice = retailPrice;
  } else if (
    row.unit_jar_price != null &&
    Number.isFinite(Number(row.unit_jar_price))
  ) {
    const n = Number(row.unit_jar_price);
    if (n >= 0) unitJarPrice = n;
  }

  let targetNetAmount: number | null = null;
  if (row.target_net_amount != null && Number.isFinite(Number(row.target_net_amount))) {
    targetNetAmount = Number(row.target_net_amount);
  }

  const gramaj =
    row.gramaj?.trim() ||
    resolveRetailProductGramaj({
      content: source.content ?? null,
      unit_price_text: source.unit_price_text,
      description: source.description,
    });

  return {
    id: String(row.id),
    sourceProductId: String(source.id),
    displayName: source.name.trim(),
    gramaj,
    retailPrice,
    priceByCapacity,
    tierColumnsPresent,
    unitJarPrice,
    targetNetAmount,
    imageUrl: source.image_url?.trim() || null,
    secondaryImageUrl: source.image_url_2?.trim() || null,
    allowedCapacities: allowed,
    sortOrder: Number(row.sort_order) || 0,
    catalogSection: role === 'fresh_addon' ? 'fresh_artichoke' : 'jar',
    countsTowardBoxCapacity: countsToward,
    sourceProductSlug: source.slug?.trim() || null,
    sourceProductStock:
      typeof source.stock === 'number' && Number.isFinite(source.stock)
        ? Math.floor(source.stock)
        : null,
  };
}

async function fetchCustomBoxProductRows(sb: SupabaseClient, role?: CustomBoxProductRole) {
  let query = sb
    .from('custom_box_products')
    .select(
      'id, source_product_id, is_enabled, sort_order, unit_jar_price, price_3, price_6, price_12, target_net_amount, allowed_capacities, product_role, counts_toward_box_capacity, gramaj'
    )
    .order('sort_order', { ascending: true });

  if (role) {
    query = query.eq('product_role', role);
  }

  const { data, error } = await query;
  if (error) {
    if (error.code === '42703') {
      console.warn('[custom-box] catalog columns missing — migration 20260408 uygulanmamış olabilir');
    } else {
      console.error('[custom-box] custom_box_products', error);
    }
    return [];
  }
  return (data ?? []) as CustomBoxProductRow[];
}

export async function fetchCustomBoxStorefrontCatalogFromDb(
  sb: SupabaseClient,
  options?: { storefrontOnly?: boolean }
): Promise<CustomBoxStorefrontCatalog> {
  const storefrontOnly = options?.storefrontOnly !== false;
  const rows = await fetchCustomBoxProductRows(sb);
  if (rows.length === 0) {
    return { jarProducts: [], freshArtichokeProducts: [] };
  }

  const sourceIds = [
    ...new Set(rows.map((r) => r.source_product_id).filter((id): id is string => Boolean(id))),
  ];

  if (sourceIds.length === 0) {
    return { jarProducts: [], freshArtichokeProducts: [] };
  }

  const { data: productRows, error: productsError } = await sb
    .from('products')
    .select(SOURCE_SELECT)
    .in('id', sourceIds)
    .eq('sales_channel', RETAIL_SALES_CHANNEL);

  if (productsError || !productRows) {
    console.error('[custom-box] products join', productsError);
    return { jarProducts: [], freshArtichokeProducts: [] };
  }

  const sources = new Map<string, SourceProductRow>();
  for (const raw of productRows) {
    const p = normalizeSourceProduct(raw as Record<string, unknown>);
    if (p) sources.set(p.id, p);
  }

  const jarProducts: CustomBoxCatalogProduct[] = [];
  const freshArtichokeProducts: CustomBoxCatalogProduct[] = [];

  for (const row of rows) {
    if (storefrontOnly && !row.is_enabled) continue;
    const source = row.source_product_id
      ? (sources.get(String(row.source_product_id)) ?? null)
      : null;
    const mapped = mapRowToCatalogProduct(row, source);
    if (!mapped) continue;

    if (mapped.catalogSection === 'fresh_artichoke') {
      freshArtichokeProducts.push(mapped);
    } else {
      jarProducts.push(mapped);
    }
  }

  return { jarProducts, freshArtichokeProducts };
}

export async function fetchJarCatalogForValidation(
  sb: SupabaseClient
): Promise<CustomBoxCatalogProduct[]> {
  const { jarProducts } = await fetchCustomBoxStorefrontCatalogFromDb(sb, {
    storefrontOnly: true,
  });
  return jarProducts.filter(
    (p) =>
      p.priceByCapacity[3] != null ||
      p.priceByCapacity[6] != null ||
      p.priceByCapacity[12] != null ||
      p.unitJarPrice != null
  );
}

/** Admin: tüm katalog satırları (pasif dahil) + perakende referans fiyatı */
export type AdminCustomBoxCatalogRow = CustomBoxProductRow & {
  source?: SourceProductRow | null;
  retailPrice: number | null;
};

export async function fetchAdminCustomBoxCatalog(
  sb: SupabaseClient
): Promise<AdminCustomBoxCatalogRow[]> {
  const rows = await fetchCustomBoxProductRows(sb);
  const sourceIds = [
    ...new Set(rows.map((r) => r.source_product_id).filter((id): id is string => Boolean(id))),
  ];

  const sources = new Map<string, SourceProductRow>();
  if (sourceIds.length > 0) {
    const { data: productRows } = await sb
      .from('products')
      .select(SOURCE_SELECT)
      .in('id', sourceIds);
    for (const raw of productRows ?? []) {
      const p = normalizeSourceProduct(raw as Record<string, unknown>);
      if (p) sources.set(p.id, p);
    }
  }

  return rows.map((row) => {
    const source = row.source_product_id ? sources.get(String(row.source_product_id)) ?? null : null;
    return {
      ...row,
      source,
      retailPrice: source && typeof source.price === 'number' ? source.price : null,
    };
  });
}

export function isCustomBoxProductPurchasable(
  product: CustomBoxCatalogProduct,
  capacity?: number
): boolean {
  if (capacity != null) {
    return isPurchasableForBoxCapacity(product, capacity);
  }
  if (product.catalogSection === 'fresh_artichoke') {
    return product.unitJarPrice != null && Number.isFinite(product.unitJarPrice);
  }
  const { priceByCapacity } = product;
  return (
    priceByCapacity[3] != null ||
    priceByCapacity[6] != null ||
    priceByCapacity[12] != null
  );
}