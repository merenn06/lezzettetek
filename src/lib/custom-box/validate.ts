import type {
  CustomBoxCatalogProduct,
  CustomBoxLineSelection,
  CustomBoxSizeConfig,
} from '@/types/custom-box';
import { countSelectedJars } from './pricing';
import { calculateTieredBoxPricing, getCatalogUnitPriceForCapacity } from './size-pricing';

export type CustomBoxStockRow = {
  id: string;
  usesSourceStock: boolean;
  dedicatedStock: number | null;
  sourceProductId: string | null;
  sourceProductStock: number | null;
};

export type ResolvedCustomBoxLine = {
  boxProductId: string;
  displayName: string;
  gramaj: string | null;
  imageUrl: string | null;
  unitJarPrice: number;
  quantity: number;
  sourceProductId: string | null;
  retailUnitPrice: number | null;
};

export type ValidateCustomBoxResult =
  | {
      ok: true;
      capacity: number;
      discountPercent: number;
      label: string;
      pricing: ReturnType<typeof calculateTieredBoxPricing>;
      resolvedLines: ResolvedCustomBoxLine[];
    }
  | { ok: false; error: string };

export function validateCustomBoxBuild(input: {
  size: CustomBoxSizeConfig;
  selections: CustomBoxLineSelection[];
  catalog: CustomBoxCatalogProduct[];
  stockByProductId: Map<string, CustomBoxStockRow>;
}): ValidateCustomBoxResult {
  const { size, selections, catalog, stockByProductId } = input;

  if (!size.isEnabled) {
    return { ok: false, error: 'Seçilen kutu boyutu şu anda kullanılamıyor.' };
  }

  const catalogMap = new Map(catalog.map((p) => [p.id, p]));
  const merged: Record<string, number> = {};
  for (const sel of selections) {
    if (sel.quantity <= 0) continue;
    merged[sel.boxProductId] = (merged[sel.boxProductId] || 0) + sel.quantity;
  }

  const jarCount = countSelectedJars(merged);
  if (jarCount !== size.capacity) {
    return {
      ok: false,
      error: `Kutu tam dolu olmalı (${jarCount}/${size.capacity} kavanoz seçildi).`,
    };
  }

  const resolvedLines: ResolvedCustomBoxLine[] = [];
  const pricingLines: Array<{
    boxUnitPrice: number;
    retailUnitPrice: number | null;
    quantity: number;
  }> = [];

  for (const [boxProductId, quantity] of Object.entries(merged)) {
    const product = catalogMap.get(boxProductId);
    if (!product) {
      return { ok: false, error: 'Geçersiz kutu ürünü bulundu.' };
    }
    if (product.countsTowardBoxCapacity === false || product.catalogSection === 'fresh_artichoke') {
      return {
        ok: false,
        error: `"${product.displayName}" özel kutu kavanoz seçimine dahil edilemez.`,
      };
    }
    if (!product.allowedCapacities.includes(size.capacity)) {
      return {
        ok: false,
        error: `"${product.displayName}" bu kutu boyutu için uygun değil.`,
      };
    }

    const unitPrice = getCatalogUnitPriceForCapacity(product, size.capacity);
    if (unitPrice == null || !Number.isFinite(unitPrice)) {
      return {
        ok: false,
        error: `"${product.displayName}" için ${size.capacity}'lü kutu fiyatı henüz tanımlanmadı.`,
      };
    }

    const stock = stockByProductId.get(boxProductId);
    if (!stock) {
      return { ok: false, error: `"${product.displayName}" stok bilgisi doğrulanamadı.` };
    }

    const available = stock.usesSourceStock
      ? stock.sourceProductStock ?? 0
      : stock.dedicatedStock ?? 0;

    if (quantity > available) {
      return {
        ok: false,
        error: `"${product.displayName}" için yeterli stok yok (kalan: ${available}).`,
      };
    }

    resolvedLines.push({
      boxProductId,
      displayName: product.displayName,
      gramaj: product.gramaj,
      imageUrl: product.imageUrl,
      unitJarPrice: unitPrice,
      quantity,
      sourceProductId: stock.usesSourceStock ? stock.sourceProductId : null,
      retailUnitPrice: product.retailPrice,
    });

    pricingLines.push({
      boxUnitPrice: unitPrice,
      retailUnitPrice: product.retailPrice,
      quantity,
    });
  }

  const pricing = calculateTieredBoxPricing(pricingLines);

  return {
    ok: true,
    capacity: size.capacity,
    discountPercent: pricing.effectiveDiscountPercent,
    label: size.label,
    pricing,
    resolvedLines,
  };
}

export function canAddJarToBox(currentLines: Record<string, number>, capacity: number): boolean {
  return countSelectedJars(currentLines) < capacity;
}