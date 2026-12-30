/**
 * "ODUN ATEŞİNDE" sağ üst kuşağının gösterileceği 4 ürün.
 * Yalnızca açıkça belirtilen slug veya ID ile eşleşir.
 */
const WOOD_FIRED_SLUGS = new Set<string>([
  'urun-domates-sos',
  'urun-domates-biber-sos',
  'urun-uzum-pekmezi',
  'urun-kapya-biberli-domates-salcasi',
]);

const WOOD_FIRED_IDS = new Set<string>([
  'aa1de384-fa8d-4ef7-a261-700efbf9e7b3',
  'f599705f-7b36-4c35-bd00-33ff520bb6a5',
  'f515f00e-7286-4967-95d4-c270a934638a',
  'bdff42a1-6b57-400d-a94b-5c517fd53f30',
]);

export function isWoodFiredProduct(product: { id?: string | null; slug?: string | null }): boolean {
  const slug = product.slug?.trim();
  if (slug && WOOD_FIRED_SLUGS.has(slug)) return true;
  const id = product.id?.trim();
  if (id && WOOD_FIRED_IDS.has(id)) return true;
  return false;
}

const NO_ADDED_SUGAR_SLUGS = new Set<string>(['urun-kabak-puresi']);
const PROMO_RIBBON_SLUGS = new Set<string>(['urun-besli-enginar', 'dogranmis_enginar']);

export type RightRibbonLabel = 'ODUN ATEŞİNDE' | 'İLAVE ŞEKER İÇERMEZ' | 'PROMOSYON';

export function getRightRibbonLabel(product: {
  id?: string | null;
  slug?: string | null;
}): RightRibbonLabel | null {
  if (isWoodFiredProduct(product)) return 'ODUN ATEŞİNDE';
  const slug = product.slug?.trim();
  if (slug && NO_ADDED_SUGAR_SLUGS.has(slug)) return 'İLAVE ŞEKER İÇERMEZ';
  if (slug && PROMO_RIBBON_SLUGS.has(slug)) return 'PROMOSYON';
  return null;
}
