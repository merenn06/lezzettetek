import type { CustomBoxOrderPayload } from '@/types/custom-box';
import { createClient } from '@supabase/supabase-js';
import {
  fetchCustomBoxSettings,
  fetchCustomBoxCatalogForOrderValidation,
  fetchCustomBoxStockMap,
} from './server';
import { isCustomBoxTieredPricingReady } from './infrastructure';
import { validateCustomBoxBuild, type ResolvedCustomBoxLine } from './validate';
import { calculateTieredBoxPricing } from './pricing';

export type ResolvedCustomBoxForOrder = {
  sizeId: string;
  capacity: number;
  label: string;
  discountPercent: number;
  subtotalBeforeDiscount: number;
  discountAmount: number;
  finalPrice: number;
  resolvedLines: ResolvedCustomBoxLine[];
};

export async function resolveCustomBoxesFromPayload(
  boxes: CustomBoxOrderPayload[]
): Promise<ResolvedCustomBoxForOrder[]> {
  if (!boxes.length) return [];

  const { isCustomBoxLocalPreview } = await import('./preview');
  if (isCustomBoxLocalPreview()) {
    throw new Error('Önizleme modunda sipariş oluşturulamaz.');
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const sb =
    supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
  const tieredReady = await isCustomBoxTieredPricingReady(sb);
  if (!tieredReady) {
    throw new Error(
      'Kutu fiyatlandırma migration’ı (price_3/6/12) henüz uygulanmadı; sipariş oluşturulamaz.'
    );
  }

  const settings = await fetchCustomBoxSettings();
  if (!settings.isEnabled) {
    throw new Error('Özel kutu sistemi şu anda aktif değil.');
  }

  const catalog = await fetchCustomBoxCatalogForOrderValidation();
  const stockMap = await fetchCustomBoxStockMap();
  const resolved: ResolvedCustomBoxForOrder[] = [];

  for (const box of boxes) {
    const size = settings.sizes.find((s) => s.id === box.sizeId && s.isEnabled);
    if (!size) {
      throw new Error('Geçersiz veya kapalı kutu boyutu.');
    }

    const result = validateCustomBoxBuild({
      size,
      selections: box.lines,
      catalog,
      stockByProductId: stockMap,
    });

    if (!result.ok) {
      throw new Error(result.error);
    }

    resolved.push({
      sizeId: size.id,
      capacity: size.capacity,
      label: size.label,
      discountPercent: result.pricing.effectiveDiscountPercent,
      subtotalBeforeDiscount: result.pricing.compareAtSubtotal,
      discountAmount: result.pricing.savingsAmount,
      finalPrice: result.pricing.finalPrice,
      resolvedLines: result.resolvedLines,
    });
  }

  return resolved;
}

/** İstemci gönderimi ile sunucu yeniden hesaplaması tutarlı mı? */
export function assertClientBoxPricing(
  clientFinalPrice: number,
  serverBox: ResolvedCustomBoxForOrder
): void {
  const repriced = calculateTieredBoxPricing(
    serverBox.resolvedLines.map((l) => ({
      boxUnitPrice: l.unitJarPrice,
      retailUnitPrice: null,
      quantity: l.quantity,
    }))
  );
  if (Math.abs(repriced.finalPrice - serverBox.finalPrice) > 0.02) {
    throw new Error('Kutu fiyatı doğrulanamadı.');
  }
  if (Math.abs(clientFinalPrice - serverBox.finalPrice) > 0.02) {
    throw new Error('Kutu fiyatı sunucu ile uyuşmuyor.');
  }
}