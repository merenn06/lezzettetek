import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { fetchAdminCustomBoxCatalog } from '@/lib/custom-box/catalog-db';
import type { CustomBoxProductRole } from '@/lib/custom-box/catalog-db';
import { fetchCustomBoxSettings } from '@/lib/custom-box/server';
import {
  isEligibleFreshAddonSourceProduct,
  isEligibleJarCatalogSourceProduct,
} from '@/lib/custom-box/retail-product-eligibility';
import { resolveRetailProductGramaj } from '@/lib/custom-box/retail-jar-catalog';
import { RETAIL_SALES_CHANNEL } from '@/lib/products/retail-store';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ProductCategory } from '@/types/product';
import {
  DEFAULT_CUSTOM_BOX_COST_SETTINGS,
  costSettingsToDbPatch,
  mapCostSettingsRow,
  type CustomBoxCostSettings,
} from '@/lib/custom-box/cost-model';

function parseOptionalPrice(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(String(value).replace(',', '.'));
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function rowHasAnyCatalogPrice(row: {
  unit_jar_price?: number | null;
  price_3?: number | null;
  price_6?: number | null;
  price_12?: number | null;
  product_role?: string | null;
}): boolean {
  if (row.product_role === 'fresh_addon') {
    return row.unit_jar_price != null;
  }
  return (
    row.price_3 != null ||
    row.price_6 != null ||
    row.price_12 != null ||
    row.unit_jar_price != null
  );
}

function parseJoinedCategory(value: unknown): ProductCategory | null {
  const raw =
    value && typeof value === 'object' ? (Array.isArray(value) ? value[0] : value) : null;
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (o.id == null || o.slug == null || o.name == null || o.sort_order == null) return null;
  return {
    id: String(o.id),
    slug: String(o.slug),
    name: String(o.name),
    sort_order: Number(o.sort_order),
  };
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase =
  supabaseUrl && supabaseServiceKey ? createClient(supabaseUrl, supabaseServiceKey) : null;

const ALLOWED_ROLES = new Set(['admin', 'staff']);

async function requireAdminSession(): Promise<boolean> {
  const sb = await createSupabaseServerClient();
  const {
    data: { session },
  } = await sb.auth.getSession();
  if (!session) return false;
  const { data: profile } = await sb
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .maybeSingle();
  const role = profile?.role ? String(profile.role).trim().toLowerCase() : '';
  return ALLOWED_ROLES.has(role);
}

export const dynamic = 'force-dynamic';

const RETAIL_LIST_SELECT = `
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
  sort_order,
  category:categories ( id, slug, name, sort_order )
`;

export async function GET() {
  const authorized = await requireAdminSession();
  if (!authorized) {
    return NextResponse.json({ success: false, error: 'Yetkisiz' }, { status: 403 });
  }

  const settings = await fetchCustomBoxSettings();

  if (!supabase) {
    return NextResponse.json({
      success: true,
      settings,
      jarCatalog: [],
      freshCatalog: [],
      bulkJarCandidates: [],
      bulkFreshCandidates: [],
    });
  }

  const catalog = await fetchAdminCustomBoxCatalog(supabase);
  const jarCatalog = catalog.filter((r) => (r.product_role ?? 'jar') !== 'fresh_addon');
  const freshCatalog = catalog.filter((r) => r.product_role === 'fresh_addon');

  const linkedIds = new Set(
    catalog.map((r) => r.source_product_id).filter((id): id is string => Boolean(id))
  );

  const { data: retailRows } = await supabase
    .from('products')
    .select(RETAIL_LIST_SELECT)
    .eq('sales_channel', RETAIL_SALES_CHANNEL)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  const bulkJarCandidates: Array<{ id: string; name: string; price: number; stock: number }> = [];
  const bulkFreshCandidates: Array<{ id: string; name: string; price: number; stock: number }> = [];

  for (const raw of retailRows ?? []) {
    const row = raw as Record<string, unknown>;
    const id = String(row.id);
    if (linkedIds.has(id)) continue;

    const category = parseJoinedCategory(row.category);

    const product = {
      id,
      name: String(row.name),
      slug: String(row.slug),
      price: Number(row.price),
      stock: Number(row.stock),
      sales_channel: RETAIL_SALES_CHANNEL,
      is_active: true,
      category,
    };

    if (isEligibleFreshAddonSourceProduct(product)) {
      bulkFreshCandidates.push({
        id,
        name: product.name,
        price: product.price,
        stock: product.stock,
      });
    } else if (isEligibleJarCatalogSourceProduct(product)) {
      bulkJarCandidates.push({
        id,
        name: product.name,
        price: product.price,
        stock: product.stock,
      });
    }
  }

  let costSettings: CustomBoxCostSettings = DEFAULT_CUSTOM_BOX_COST_SETTINGS;
  const { data: costRow, error: costError } = await supabase
    .from('custom_box_cost_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (!costError && costRow) {
    costSettings = mapCostSettingsRow(costRow as Record<string, unknown>);
  }

  return NextResponse.json({
    success: true,
    settings,
    costSettings,
    jarCatalog,
    freshCatalog,
    bulkJarCandidates,
    bulkFreshCandidates,
  });
}

async function getNextSortOrder(role: CustomBoxProductRole): Promise<number> {
  const { data } = await supabase!
    .from('custom_box_products')
    .select('sort_order')
    .eq('product_role', role)
    .order('sort_order', { ascending: false })
    .limit(1);
  const max = data?.[0]?.sort_order != null ? Number(data[0].sort_order) : -1;
  return max + 1;
}

async function insertCatalogFromSource(
  sourceProductId: string,
  role: CustomBoxProductRole,
  sortOrder: number
) {
  const { data: product, error: productError } = await supabase!
    .from('products')
    .select('id, name, description, unit_price_text, price')
    .eq('id', sourceProductId)
    .eq('sales_channel', RETAIL_SALES_CHANNEL)
    .maybeSingle();

  if (productError || !product) {
    throw new Error('Perakende ürün bulunamadı.');
  }

  const gramaj = resolveRetailProductGramaj({
    content: null,
    unit_price_text: product.unit_price_text,
    description: product.description,
  });

  const row: Record<string, unknown> = {
    is_enabled: false,
    sort_order: sortOrder,
    display_name: String(product.name).trim(),
    gramaj,
    unit_jar_price: null,
    price_3: null,
    price_6: null,
    price_12: null,
    target_net_amount: null,
    image_url: null,
    source_product_id: sourceProductId,
    uses_source_stock: true,
    dedicated_stock: null,
    allowed_capacities: role === 'fresh_addon' ? [] : [3, 6, 12],
    product_role: role,
    counts_toward_box_capacity: role !== 'fresh_addon',
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase!.from('custom_box_products').insert(row);
  if (error) throw error;
}

export async function PUT(req: Request) {
  if (!supabase) {
    return NextResponse.json({ success: false, error: 'Supabase yapılandırması eksik.' }, { status: 500 });
  }

  const authorized = await requireAdminSession();
  if (!authorized) {
    return NextResponse.json({ success: false, error: 'Yetkisiz' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const {
      isEnabled,
      sizes,
      product,
      deleteProductId,
      reorder,
      bulkAdd,
      bulkPrices,
      toggleEnabled,
      costSettings,
    } = body as {
      isEnabled?: boolean;
      sizes?: Array<{ id: string; discountPercent?: number; isEnabled?: boolean }>;
      product?: Record<string, unknown> | null;
      deleteProductId?: string;
      reorder?: Array<{ id: string; sort_order: number }>;
      bulkAdd?: { sourceProductIds?: string[]; productRole?: CustomBoxProductRole };
      bulkPrices?: Array<{
        id: string;
        unit_jar_price?: number | null;
        price_3?: number | null;
        price_6?: number | null;
        price_12?: number | null;
        target_net_amount?: number | null;
      }>;
      toggleEnabled?: { id: string; is_enabled: boolean };
      costSettings?: CustomBoxCostSettings;
    };

    if (costSettings && typeof costSettings === 'object') {
      const merged = { ...DEFAULT_CUSTOM_BOX_COST_SETTINGS, ...costSettings };
      await supabase
        .from('custom_box_cost_settings')
        .upsert({ id: 1, ...costSettingsToDbPatch(merged) });
    }

    if (typeof isEnabled === 'boolean') {
      await supabase.from('custom_box_settings').upsert({ id: 1, is_enabled: isEnabled });
    }

    if (Array.isArray(sizes)) {
      for (const size of sizes) {
        if (!size?.id) continue;
        const patch: Record<string, unknown> = { id: size.id };
        if (typeof size.discountPercent === 'number') {
          patch.discount_percent = size.discountPercent;
        }
        if (typeof size.isEnabled === 'boolean') {
          patch.is_enabled = size.isEnabled;
        }
        await supabase.from('custom_box_sizes').upsert(patch);
      }
    }

    if (bulkAdd && Array.isArray(bulkAdd.sourceProductIds) && bulkAdd.sourceProductIds.length > 0) {
      const role: CustomBoxProductRole =
        bulkAdd.productRole === 'fresh_addon' ? 'fresh_addon' : 'jar';
      let sort = await getNextSortOrder(role);

      for (const sourceId of bulkAdd.sourceProductIds) {
        const { data: existing } = await supabase
          .from('custom_box_products')
          .select('id')
          .eq('source_product_id', sourceId)
          .maybeSingle();
        if (existing?.id) continue;

        const { data: src } = await supabase
          .from('products')
          .select(RETAIL_LIST_SELECT)
          .eq('id', sourceId)
          .maybeSingle();

        if (!src) continue;

        const row = src as Record<string, unknown>;
        const category = parseJoinedCategory(row.category);

        const pick = {
          id: sourceId,
          name: String(row.name),
          slug: String(row.slug),
          sales_channel: RETAIL_SALES_CHANNEL,
          is_active: true,
          category,
        };

        if (role === 'fresh_addon' && !isEligibleFreshAddonSourceProduct(pick)) continue;
        if (role === 'jar' && !isEligibleJarCatalogSourceProduct(pick)) continue;

        await insertCatalogFromSource(sourceId, role, sort);
        sort += 1;
      }
    }

    if (Array.isArray(bulkPrices)) {
      for (const entry of bulkPrices) {
        if (!entry?.id) continue;

        const patch: Record<string, unknown> = {
          updated_at: new Date().toISOString(),
        };

        if ('unit_jar_price' in entry) {
          const price = parseOptionalPrice(entry.unit_jar_price);
          if (entry.unit_jar_price != null && price === null) {
            return NextResponse.json({ success: false, error: 'Geçersiz kutu fiyatı.' }, { status: 400 });
          }
          patch.unit_jar_price = price;
        }
        for (const key of ['price_3', 'price_6', 'price_12', 'target_net_amount'] as const) {
          if (key in entry) {
            const price = parseOptionalPrice(entry[key]);
            const rawVal = entry[key];
            if (rawVal != null && String(rawVal).trim() !== '' && price === null) {
              return NextResponse.json({ success: false, error: `Geçersiz ${key}.` }, { status: 400 });
            }
            patch[key] = price;
          }
        }

        await supabase.from('custom_box_products').update(patch).eq('id', entry.id);
      }
    }

    if (toggleEnabled?.id) {
      const { data: row } = await supabase
        .from('custom_box_products')
        .select('unit_jar_price, price_3, price_6, price_12, product_role')
        .eq('id', toggleEnabled.id)
        .maybeSingle();

      if (toggleEnabled.is_enabled && row && !rowHasAnyCatalogPrice(row)) {
        return NextResponse.json(
          {
            success: false,
            error: 'Kutu fiyatı girilmeden ürün aktif edilemez.',
          },
          { status: 400 }
        );
      }

      await supabase
        .from('custom_box_products')
        .update({
          is_enabled: toggleEnabled.is_enabled,
          updated_at: new Date().toISOString(),
        })
        .eq('id', toggleEnabled.id);
    }

    if (Array.isArray(reorder)) {
      for (const row of reorder) {
        if (!row?.id) continue;
        await supabase
          .from('custom_box_products')
          .update({ sort_order: row.sort_order })
          .eq('id', row.id);
      }
    }

    if (typeof deleteProductId === 'string' && deleteProductId) {
      await supabase.from('custom_box_products').delete().eq('id', deleteProductId);
    }

    if (product && typeof product === 'object') {
      const role: CustomBoxProductRole =
        product.product_role === 'fresh_addon' ? 'fresh_addon' : 'jar';
      const usesSource = product.uses_source_stock !== false;

      const rawPrice = product.unit_jar_price;
      const unitPrice =
        rawPrice === null || rawPrice === undefined || rawPrice === ''
          ? null
          : Number(rawPrice);

      if (unitPrice !== null && (!Number.isFinite(unitPrice) || unitPrice < 0)) {
        return NextResponse.json({ success: false, error: 'Geçersiz kutu fiyatı.' }, { status: 400 });
      }

      const wantEnabled = product.is_enabled === true;
      if (wantEnabled && unitPrice === null) {
        return NextResponse.json(
          { success: false, error: 'Kutu fiyatı olmadan aktif edilemez.' },
          { status: 400 }
        );
      }

      const row: Record<string, unknown> = {
        is_enabled: wantEnabled,
        sort_order: Number(product.sort_order ?? 0),
        display_name: String(product.display_name ?? '').trim(),
        gramaj: product.gramaj ? String(product.gramaj) : null,
        unit_jar_price: unitPrice,
        image_url: null,
        source_product_id: product.source_product_id ? String(product.source_product_id) : null,
        uses_source_stock: usesSource,
        dedicated_stock: usesSource
          ? null
          : product.dedicated_stock !== null && product.dedicated_stock !== undefined
            ? Number(product.dedicated_stock)
            : 0,
        allowed_capacities:
          role === 'fresh_addon'
            ? []
            : Array.isArray(product.allowed_capacities)
              ? product.allowed_capacities
              : [3, 6, 12],
        product_role: role,
        counts_toward_box_capacity: role !== 'fresh_addon',
        updated_at: new Date().toISOString(),
      };

      if (!row.source_product_id) {
        return NextResponse.json(
          { success: false, error: 'Kaynak perakende ürün zorunlu.' },
          { status: 400 }
        );
      }

      if (!row.display_name) {
        const { data: src } = await supabase
          .from('products')
          .select('name')
          .eq('id', row.source_product_id)
          .maybeSingle();
        row.display_name = String(src?.name ?? '').trim();
      }

      if (product.id) {
        const { error } = await supabase
          .from('custom_box_products')
          .update(row)
          .eq('id', product.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('custom_box_products').insert(row);
        if (error) throw error;
      }
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[admin/custom-box] PUT', err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Kayıt hatası' },
      { status: 500 }
    );
  }
}