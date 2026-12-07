import type { SupabaseClient } from '@supabase/supabase-js';
import { resolveRetailProductGramaj } from './retail-jar-catalog';
import { normalizeTieredBoxPrices } from './size-pricing';
import { RETAIL_SALES_CHANNEL } from '@/lib/products/retail-store';
import type { CustomBoxCatalogProduct, CustomBoxStorefrontCatalog } from '@/types/custom-box';
import {
  V2_APPROVED_JAR_CATALOG,
  V2_FRESH_ARTICHOKE_SLUGS,
} from './v2-approved-catalog-data';
import { isCustomBoxLocalPreview } from './preview';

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
  content,
  category:categories (
    id,
    slug,
    name,
    sort_order
  )
`;

type SourceRow = {
  id: string;
  name: string;
  slug: string;
  price: number;
  stock: number;
  image_url: string | null;
  image_url_2: string | null;
  description: string | null;
  unit_price_text: string | null;
  is_active: boolean;
  content?: string | null;
};

function previewCatalogId(sourceProductId: string, role: 'jar' | 'fresh'): string {
  return role === 'fresh' ? `preview-fresh-${sourceProductId}` : `preview-jar-${sourceProductId}`;
}

function resolveRetailPrice(
  source: SourceRow,
  previewRetail: number | null | undefined
): number | null {
  if (isCustomBoxLocalPreview() && previewRetail != null && Number.isFinite(previewRetail)) {
    return previewRetail;
  }
  const p = Number(source.price);
  return Number.isFinite(p) ? p : null;
}

function mapJarProduct(
  entry: (typeof V2_APPROVED_JAR_CATALOG)[number],
  source: SourceRow
): CustomBoxCatalogProduct | null {
  if (entry.physicalBoxBlocked || !entry.tier) return null;
  if (source.is_active === false) return null;

  const priceByCapacity = normalizeTieredBoxPrices({
    priceByCapacity: {
      3: entry.tier.price3,
      6: entry.tier.price6,
      12: entry.tier.price12,
    },
    unitJarPrice: null,
    tierColumnsPresent: true,
  });

  const retailPrice = resolveRetailPrice(source, entry.previewRetailPrice);
  const gramaj = resolveRetailProductGramaj({
    content: source.content ?? null,
    unit_price_text: source.unit_price_text,
    description: source.description ?? '',
  });

  return {
    id: previewCatalogId(source.id, 'jar'),
    sourceProductId: source.id,
    displayName: source.name.trim(),
    gramaj,
    retailPrice,
    priceByCapacity,
    tierColumnsPresent: true,
    unitJarPrice: null,
    targetNetAmount: entry.tier.targetNetAmount,
    imageUrl: source.image_url?.trim() || null,
    secondaryImageUrl: source.image_url_2?.trim() || null,
    allowedCapacities: [3, 6, 12],
    sortOrder: entry.sortOrder,
    catalogSection: 'jar',
    countsTowardBoxCapacity: true,
    sourceProductSlug: source.slug,
    sourceProductStock:
      typeof source.stock === 'number' && Number.isFinite(source.stock)
        ? Math.floor(source.stock)
        : null,
  };
}

function mapFreshProduct(source: SourceRow, sortOrder: number): CustomBoxCatalogProduct | null {
  if (source.is_active === false) return null;
  const retail = Number(source.price);
  const unitJarPrice = Number.isFinite(retail) ? retail : null;
  if (unitJarPrice == null) return null;

  return {
    id: previewCatalogId(source.id, 'fresh'),
    sourceProductId: source.id,
    displayName: source.name.trim(),
    gramaj: resolveRetailProductGramaj({
      content: source.content ?? null,
      unit_price_text: source.unit_price_text,
      description: source.description ?? '',
    }),
    retailPrice: unitJarPrice,
    priceByCapacity: { 3: null, 6: null, 12: null },
    tierColumnsPresent: true,
    unitJarPrice,
    targetNetAmount: null,
    imageUrl: source.image_url?.trim() || null,
    secondaryImageUrl: source.image_url_2?.trim() || null,
    allowedCapacities: [],
    sortOrder,
    catalogSection: 'fresh_artichoke',
    countsTowardBoxCapacity: false,
    sourceProductSlug: source.slug,
    sourceProductStock:
      typeof source.stock === 'number' && Number.isFinite(source.stock)
        ? Math.floor(source.stock)
        : null,
  };
}

/** Migration / katalog seed yokken: gerçek products + onaylı tier fiyatları (salt okunur). */
export async function fetchV2ApprovedPreviewCatalog(
  sb: SupabaseClient
): Promise<CustomBoxStorefrontCatalog> {
  const jarIds = V2_APPROVED_JAR_CATALOG.filter((e) => !e.physicalBoxBlocked).map(
    (e) => e.sourceProductId
  );

  const { data: jarRows } = await sb
    .from('products')
    .select(SOURCE_SELECT)
    .in('id', jarIds)
    .eq('sales_channel', RETAIL_SALES_CHANNEL);

  const jarById = new Map<string, SourceRow>();
  for (const raw of jarRows ?? []) {
    if (raw?.id) jarById.set(String(raw.id), raw as SourceRow);
  }

  const jarProducts: CustomBoxCatalogProduct[] = [];
  for (const entry of V2_APPROVED_JAR_CATALOG) {
    const source = jarById.get(entry.sourceProductId);
    if (!source) continue;
    const mapped = mapJarProduct(entry, source);
    if (mapped) jarProducts.push(mapped);
  }

  jarProducts.sort((a, b) => a.sortOrder - b.sortOrder);

  const { data: freshRows } = await sb
    .from('products')
    .select(SOURCE_SELECT)
    .in('slug', [...V2_FRESH_ARTICHOKE_SLUGS])
    .eq('sales_channel', RETAIL_SALES_CHANNEL)
    .order('price', { ascending: true });

  const freshArtichokeProducts: CustomBoxCatalogProduct[] = [];
  const slugs = [...V2_FRESH_ARTICHOKE_SLUGS];
  for (let i = 0; i < (freshRows ?? []).length; i++) {
    const row = freshRows![i] as SourceRow;
    const slugIdx = slugs.indexOf(row.slug as (typeof slugs)[number]);
    const mapped = mapFreshProduct(row, slugIdx >= 0 ? slugIdx * 10 : 100 + i);
    if (mapped) freshArtichokeProducts.push(mapped);
  }
  freshArtichokeProducts.sort((a, b) => a.sortOrder - b.sortOrder);

  return { jarProducts, freshArtichokeProducts };
}

/** DB katalog satırına onaylı tier fiyatlarını bindir (önizleme / tier SQL öncesi). */
export function overlayApprovedTierPricesOnCatalog(
  products: CustomBoxCatalogProduct[]
): CustomBoxCatalogProduct[] {
  const tierBySource = new Map(
    V2_APPROVED_JAR_CATALOG.map((e) => [e.sourceProductId, e] as const)
  );

  return products.map((p) => {
    if (p.catalogSection === 'fresh_artichoke') return p;
    const entry = tierBySource.get(p.sourceProductId);
    if (!entry?.tier) return p;
    const hasTier =
      p.priceByCapacity[3] != null ||
      p.priceByCapacity[6] != null ||
      p.priceByCapacity[12] != null;
    if (hasTier) return p;

    const priceByCapacity = normalizeTieredBoxPrices({
      priceByCapacity: {
        3: entry.tier.price3,
        6: entry.tier.price6,
        12: entry.tier.price12,
      },
      unitJarPrice: null,
      tierColumnsPresent: true,
    });

    const retailPrice =
      isCustomBoxLocalPreview() && entry.previewRetailPrice != null
        ? entry.previewRetailPrice
        : p.retailPrice;

    return {
      ...p,
      priceByCapacity,
      tierColumnsPresent: true,
      retailPrice,
      targetNetAmount: entry.tier.targetNetAmount ?? p.targetNetAmount,
    };
  });
}