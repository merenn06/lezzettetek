import type { CustomBoxCatalogProduct, StoredCustomBox } from '@/types/custom-box';
import type { Product } from '@/types/product';
import { RETAIL_SALES_CHANNEL } from '@/lib/products/retail-store';

/** Taze enginar paketini sepet satırı (products.id) olarak eşler */
export function freshCatalogToCartProduct(
  catalog: CustomBoxCatalogProduct
): Product | null {
  if (
    catalog.catalogSection !== 'fresh_artichoke' ||
    !catalog.sourceProductId ||
    catalog.retailPrice == null ||
    !Number.isFinite(catalog.retailPrice)
  ) {
    return null;
  }

  const slug =
    catalog.sourceProductSlug?.trim() ||
    `fresh-${catalog.sourceProductId.slice(0, 8)}`;

  return {
    id: catalog.sourceProductId,
    slug,
    name: catalog.displayName,
    price: catalog.retailPrice,
    stock: Math.max(0, Math.floor(Number(catalog.sourceProductStock ?? 0))),
    description: catalog.displayName,
    image_url: catalog.imageUrl?.trim() || '/placeholder.webp',
    sales_channel: RETAIL_SALES_CHANNEL,
    is_active: true,
  };
}

export type FreshAddonSyncLine = {
  catalogProductId: string;
  quantity: number;
};

interface CartItemLike {
  product: Product;
  quantity: number;
  imageUrl?: string | null;
}

function collectFreshSourceIds(
  allBoxes: StoredCustomBox[],
  freshCatalog: CustomBoxCatalogProduct[]
): Set<string> {
  const ids = new Set(freshCatalog.map((p) => p.sourceProductId).filter(Boolean));
  for (const box of allBoxes) {
    for (const line of box.addonLines ?? []) {
      if (line.sourceProductId) ids.add(line.sourceProductId);
    }
  }
  return ids;
}

/** Tüm kutulardaki taze ek satırlarından sepet ürün satırlarını yeniden oluşturur. */
export function mergeCartItemsWithFreshAddons(
  currentItems: CartItemLike[],
  allBoxes: StoredCustomBox[],
  freshCatalog: CustomBoxCatalogProduct[]
): CartItemLike[] {
  const freshSourceIds = collectFreshSourceIds(allBoxes, freshCatalog);

  const qtyBySource = new Map<string, number>();
  for (const box of allBoxes) {
    for (const line of box.addonLines ?? []) {
      const sourceId =
        line.sourceProductId ||
        freshCatalog.find((p) => p.id === line.boxProductId)?.sourceProductId;
      if (!sourceId) continue;
      qtyBySource.set(sourceId, (qtyBySource.get(sourceId) || 0) + line.quantity);
    }
  }

  const nonFresh = currentItems.filter((i) => !freshSourceIds.has(i.product.id));

  const catalogBySource = new Map(
    freshCatalog.map((p) => [p.sourceProductId, p])
  );

  const freshItems: CartItemLike[] = [];
  for (const [sourceId, qty] of qtyBySource) {
    if (qty <= 0) continue;
    const existing = currentItems.find((i) => i.product.id === sourceId);
    const catalog = catalogBySource.get(sourceId);
    const product =
      (catalog && freshCatalogToCartProduct(catalog)) ||
      (existing?.product ?? null);
    if (!product) continue;
    freshItems.push({
      product,
      quantity: qty,
      imageUrl: existing?.imageUrl ?? product.image_url ?? null,
    });
  }

  return [...nonFresh, ...freshItems];
}

/** Kutu silindikten sonra taze satırlarını kalan kutulara göre günceller (katalog gerektirmez). */
export function mergeCartItemsAfterBoxRemoved(
  currentItems: CartItemLike[],
  remainingBoxes: StoredCustomBox[]
): CartItemLike[] {
  const qtyBySource = new Map<string, number>();
  const sourceIds = new Set<string>();
  for (const box of remainingBoxes) {
    for (const line of box.addonLines ?? []) {
      const sourceId = line.sourceProductId;
      if (!sourceId) continue;
      sourceIds.add(sourceId);
      qtyBySource.set(sourceId, (qtyBySource.get(sourceId) || 0) + line.quantity);
    }
  }
  const nonFresh = currentItems.filter((i) => !sourceIds.has(i.product.id));
  const freshItems: CartItemLike[] = [];
  for (const sourceId of sourceIds) {
    const qty = qtyBySource.get(sourceId) || 0;
    const existing = currentItems.find((i) => i.product.id === sourceId);
    if (qty <= 0 || !existing) continue;
    freshItems.push({ ...existing, quantity: qty });
  }
  return [...nonFresh, ...freshItems];
}

export function buildFreshAddonSyncFromState(
  addonLines: Record<string, number>,
  freshProducts: CustomBoxCatalogProduct[]
): Array<{ product: Product; quantity: number }> {
  const out: Array<{ product: Product; quantity: number }> = [];
  for (const p of freshProducts) {
    const qty = Math.max(0, Math.floor(Number(addonLines[p.id] ?? 0)));
    if (qty <= 0) continue;
    const product = freshCatalogToCartProduct(p);
    if (product) out.push({ product, quantity: qty });
  }
  return out;
}