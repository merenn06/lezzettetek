/** Ana sayfa kategori vitrini — slug ile sabit public görseller. */
export const HOME_CATEGORY_IMAGE_BY_SLUG: Record<string, string> = {
  'taze-enginar': '/categories/taze-enginar.webp',
  'kavanoz-enginar': '/categories/kavanoz-enginar.webp',
  'ac-bitir-mezelikler': '/categories/ac-bitir-mezelikler.webp',
  tursular: '/categories/tursular.webp',
  'egenin-zengin-mutfagi': '/categories/egenin-zengin-mutfagi.webp',
  'soslar-salcalar': '/categories/soslar-salcalar.webp',
};

export const HOME_CATEGORY_VITRINE_ORDER = [
  'taze-enginar',
  'kavanoz-enginar',
  'ac-bitir-mezelikler',
  'tursular',
  'egenin-zengin-mutfagi',
  'soslar-salcalar',
] as const;

export function getHomeCategoryVitrineImage(slug: string): string | null {
  return HOME_CATEGORY_IMAGE_BY_SLUG[slug] ?? null;
}