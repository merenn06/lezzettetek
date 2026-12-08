import type { CustomBoxCatalogProduct, StoredCustomBox } from '@/types/custom-box';
import type { Product } from '@/types/product';
import { isFreeShippingEligible } from '@/lib/shipping';

type CartLine = { product: Product; quantity: number };

export type BuilderShippingEligibleBreakdown = {
  /** Sepetteki perakende + kayıtlı kutular (düzenlenen kutu ve taze çift sayımı hariç) */
  cartEligibleSubtotal: number;
  /** Oluşturulan kutunun indirim sonrası tutarı + taze ek ürünler */
  inProgressSubtotal: number;
  /** Kargo eşiği için kullanılan toplam (paket indirimi sonrası, online indirim öncesi) */
  combinedEligibleSubtotal: number;
};

export function sumFreshAddonLinesSubtotal(
  addonLines: Record<string, number>,
  freshCatalog: Pick<CustomBoxCatalogProduct, 'id' | 'retailPrice' | 'unitJarPrice'>[]
): number {
  return Object.entries(addonLines).reduce((sum, [id, qty]) => {
    if (qty <= 0) return sum;
    const p = freshCatalog.find((x) => x.id === id);
    const unit = p?.retailPrice ?? p?.unitJarPrice ?? 0;
    return sum + unit * qty;
  }, 0);
}

function sumStoredBoxFreshSubtotal(box: StoredCustomBox | null | undefined): number {
  if (!box?.addonLines?.length) return 0;
  return box.addonLines.reduce((s, line) => s + line.unitJarPrice * line.quantity, 0);
}

function collectFreshSourceProductIds(freshCatalog: CustomBoxCatalogProduct[]): Set<string> {
  return new Set(
    freshCatalog.map((p) => p.sourceProductId).filter((id): id is string => Boolean(id))
  );
}

function sumCartRetailLinesSubtotal(items: CartLine[], freshSourceIds: Set<string>): number {
  return items.reduce((sum, item) => {
    if (freshSourceIds.has(item.product.id)) return sum;
    const price = item.product.price || 0;
    return sum + price * item.quantity;
  }, 0);
}

function sumCartFreshLinesSubtotal(items: CartLine[], freshSourceIds: Set<string>): number {
  return items.reduce((sum, item) => {
    if (!freshSourceIds.has(item.product.id)) return sum;
    const price = item.product.price || 0;
    return sum + price * item.quantity;
  }, 0);
}

/** Sepet sayfası / checkout — `getTotalPrice()` ile aynı mantık */
export function computeCartShippingEligibleSubtotal(
  items: CartLine[],
  cartBoxes: StoredCustomBox[]
): number {
  const productSubtotal = items.reduce((sum, item) => {
    const price = item.product.price || 0;
    return sum + price * item.quantity;
  }, 0);
  const boxSubtotal = cartBoxes.reduce((sum, box) => sum + box.finalPrice, 0);
  return productSubtotal + boxSubtotal;
}

/**
 * Kutu oluşturucu: sepet + devam eden kutu; taze ekleri ve düzenleme modunu mükerrer saymaz.
 */
export function computeCustomBoxBuilderShippingEligible(input: {
  cartItems: CartLine[];
  cartBoxes: StoredCustomBox[];
  editingBoxId?: string | null;
  inProgressBoxFinalPrice: number;
  inProgressAddonLines: Record<string, number>;
  freshCatalog: CustomBoxCatalogProduct[];
}): BuilderShippingEligibleBreakdown {
  const freshIds = collectFreshSourceProductIds(input.freshCatalog);
  const editingId = input.editingBoxId?.trim() || null;
  const editingBox = editingId
    ? input.cartBoxes.find((b) => b.id === editingId) ?? null
    : null;

  const retailSubtotal = sumCartRetailLinesSubtotal(input.cartItems, freshIds);
  const cartFreshTotal = sumCartFreshLinesSubtotal(input.cartItems, freshIds);
  const editingFresh = sumStoredBoxFreshSubtotal(editingBox);
  const cartFreshExcludingEdit = Math.max(0, cartFreshTotal - editingFresh);

  const savedBoxesSubtotal = input.cartBoxes
    .filter((b) => !editingId || b.id !== editingId)
    .reduce((sum, box) => sum + box.finalPrice, 0);

  const inProgressFresh = sumFreshAddonLinesSubtotal(
    input.inProgressAddonLines,
    input.freshCatalog
  );
  const inProgressSubtotal = Math.max(0, input.inProgressBoxFinalPrice) + inProgressFresh;

  const cartEligibleSubtotal = retailSubtotal + cartFreshExcludingEdit + savedBoxesSubtotal;
  const combinedEligibleSubtotal = cartEligibleSubtotal + inProgressSubtotal;

  return { cartEligibleSubtotal, inProgressSubtotal, combinedEligibleSubtotal };
}

export function customBoxUnlocksFreeShipping(
  cartEligibleSubtotal: number,
  combinedEligibleSubtotal: number
): boolean {
  return (
    !isFreeShippingEligible(cartEligibleSubtotal) &&
    isFreeShippingEligible(combinedEligibleSubtotal)
  );
}