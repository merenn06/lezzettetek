import { createClient } from '@supabase/supabase-js';
import { DEFAULT_CUSTOM_BOX_SETTINGS } from './defaults';
import { isCustomBoxLocalPreview, PREVIEW_BOX_SETTINGS } from './preview';
import { fetchV2ApprovedPreviewCatalog } from './preview-catalog';
import {
  fetchCustomBoxStorefrontCatalogFromDb,
  fetchJarCatalogForValidation,
} from './catalog-db';
import type {
  CustomBoxCatalogProduct,
  CustomBoxStorefrontCatalog,
  CustomBoxSettings,
  CustomBoxSizeConfig,
  CustomBoxSizeId,
} from '@/types/custom-box';
import type { CustomBoxStockRow } from './validate';
import { isCustomBoxInfrastructureReady } from './infrastructure';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

function getAdminClient() {
  if (!supabaseUrl || !supabaseKey) return null;
  return createClient(supabaseUrl, supabaseKey);
}

function mapSize(row: Record<string, unknown>): CustomBoxSizeConfig {
  return {
    id: row.id as CustomBoxSizeId,
    capacity: Number(row.capacity),
    discountPercent: Number(row.discount_percent),
    isEnabled: row.is_enabled !== false,
    sortOrder: Number(row.sort_order ?? 0),
    label: String(row.label ?? ''),
  };
}

async function fetchCustomBoxSizesFromDb(
  sb: NonNullable<ReturnType<typeof getAdminClient>>
): Promise<CustomBoxSizeConfig[] | null> {
  const { data: sizeRows, error: sizesError } = await sb
    .from('custom_box_sizes')
    .select('*')
    .order('sort_order', { ascending: true });
  if (sizesError || !sizeRows?.length) return null;
  return sizeRows.map((row) => mapSize(row as Record<string, unknown>));
}

export async function fetchCustomBoxSettings(): Promise<CustomBoxSettings> {
  if (isCustomBoxLocalPreview()) {
    const sb = getAdminClient();
    if (sb) {
      const sizes = await fetchCustomBoxSizesFromDb(sb);
      if (sizes) {
        return { isEnabled: true, sizes };
      }
    }
    return PREVIEW_BOX_SETTINGS;
  }

  const sb = getAdminClient();
  if (!sb) return DEFAULT_CUSTOM_BOX_SETTINGS;

  const { data: settingsRow, error: settingsError } = await sb
    .from('custom_box_settings')
    .select('is_enabled')
    .eq('id', 1)
    .maybeSingle();

  if (settingsError || !settingsRow) {
    return DEFAULT_CUSTOM_BOX_SETTINGS;
  }

  const infraReady = await isCustomBoxInfrastructureReady(sb);
  if (!infraReady) {
    return DEFAULT_CUSTOM_BOX_SETTINGS;
  }

  const { data: sizeRows, error: sizesError } = await sb
    .from('custom_box_sizes')
    .select('*')
    .order('sort_order', { ascending: true });

  if (sizesError || !sizeRows?.length) {
    return { ...DEFAULT_CUSTOM_BOX_SETTINGS, isEnabled: settingsRow.is_enabled === true };
  }

  const dbEnabled = settingsRow.is_enabled === true;
  return {
    isEnabled: dbEnabled && infraReady,
    sizes: sizeRows.map((row) => mapSize(row as Record<string, unknown>)),
  };
}

export async function fetchCustomBoxCatalogForStorefront(): Promise<CustomBoxCatalogProduct[]> {
  const sb = getAdminClient();
  if (!sb) return [];

  const { jarProducts } = await fetchCustomBoxStorefrontCatalogFromDb(sb, {
    storefrontOnly: true,
  });
  return jarProducts;
}

export async function fetchCustomBoxStorefrontCatalogForStorefront(): Promise<CustomBoxStorefrontCatalog> {
  const sb = getAdminClient();
  if (!sb) {
    return { jarProducts: [], freshArtichokeProducts: [] };
  }

  const db = await fetchCustomBoxStorefrontCatalogFromDb(sb, { storefrontOnly: true });

  if (isCustomBoxLocalPreview()) {
    if (db.jarProducts.length > 0 || db.freshArtichokeProducts.length > 0) {
      return db;
    }
    console.warn(
      '[custom-box] dev preview: DB catalog empty — falling back to embedded V2 seed (check Supabase env)'
    );
    return fetchV2ApprovedPreviewCatalog(sb);
  }

  return db;
}

export async function fetchCustomBoxCatalogForOrderValidation(): Promise<CustomBoxCatalogProduct[]> {
  const sb = getAdminClient();
  if (!sb) return [];
  return fetchJarCatalogForValidation(sb);
}

export async function fetchCustomBoxStockMap(): Promise<Map<string, CustomBoxStockRow>> {
  const sb = getAdminClient();
  const map = new Map<string, CustomBoxStockRow>();
  if (!sb) return map;

  const { data, error } = await sb
    .from('custom_box_products')
    .select(
      'id, uses_source_stock, dedicated_stock, source_product_id'
    )
    .eq('is_enabled', true);

  if (error || !data) return map;

  const sourceIds = data
    .map((r) => r.source_product_id)
    .filter((id): id is string => Boolean(id));

  const stockByProductId = new Map<string, number>();
  if (sourceIds.length > 0) {
    const { data: products } = await sb
      .from('products')
      .select('id, stock')
      .in('id', sourceIds);
    for (const p of products ?? []) {
      stockByProductId.set(String(p.id), Number(p.stock));
    }
  }

  for (const row of data) {
    const sourceId = row.source_product_id ? String(row.source_product_id) : null;
    map.set(String(row.id), {
      id: String(row.id),
      usesSourceStock: row.uses_source_stock === true,
      dedicatedStock:
        row.dedicated_stock === null || row.dedicated_stock === undefined
          ? null
          : Number(row.dedicated_stock),
      sourceProductId: sourceId,
      sourceProductStock: sourceId ? stockByProductId.get(sourceId) ?? 0 : null,
    });
  }

  return map;
}