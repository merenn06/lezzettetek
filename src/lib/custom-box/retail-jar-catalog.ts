import { parseProductDescriptionSections } from '@/lib/products/parse-product-description-sections';
import type { Product } from '@/types/product';

export { CUSTOM_BOX_FRESH_ARTICHOKE_SLUGS } from './retail-product-eligibility';
export {
  fetchCustomBoxStorefrontCatalogFromDb as fetchCustomBoxStorefrontCatalog,
  fetchJarCatalogForValidation,
  isCustomBoxProductPurchasable,
} from './catalog-db';

/** Gramaj: önce katalog satırı, sonra ürün açıklaması / unit_price_text */
export function resolveRetailProductGramaj(
  product: Pick<Product, 'content' | 'unit_price_text' | 'description'>
): string | null {
  const content = product.content?.trim();
  if (content && /(\d+)\s*(g|gr|gram|ml|lt|l)\b/i.test(content)) {
    return content;
  }

  const unitText = product.unit_price_text?.trim();
  if (unitText) {
    return unitText;
  }

  const sections = parseProductDescriptionSections(product.description);
  for (const id of ['net-weight', 'drained-weight', 'jar-volume'] as const) {
    const section = sections.find((s) => s.id === id);
    if (section?.body?.trim()) {
      return section.body.trim();
    }
  }

  return null;
}