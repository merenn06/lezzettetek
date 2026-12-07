/**
 * Kampanya görselleri — public/ altındaki yollar boşluk ve Türkçe karakter içerir.
 * Next/Image ve tarayıcı için segment bazlı encode gerekir.
 */

/** Seed ile uyumlu yerel dosya yedekleri (Supabase image_url boş/yanlışsa). */
/** Supabase / ürün tablosundaki hatalı yerel yollar → gerçek public dosyası */
export const CAMPAIGN_995_LEGACY_PATH_ALIASES: Record<string, string> = {
  '/995/enginar-20-adet-995.webp': '/995/20 Adet Enginar Dev Kampanyası.webp',
  '/995/domates-salcasi-5-adet-995.webp': '/995/Köy Tipi Domates Salçası Kampanyası.webp',
  '/995/sarimsak-tursusu-4-adet-995.webp':
    '/995/Sarımsak Turşusu Dev Kampanya Posteriyesi.webp',
};

export const CAMPAIGN_995_IMAGE_FALLBACK_BY_SLUG: Record<string, string> = {
  '995-enginar-20': '/995/20 Adet Enginar Dev Kampanyası.webp',
  '995-domates-sosu-4': '/995/domates-sosu-4-adet-995.webp',
  '995-domates-salcasi-5': '/995/Köy Tipi Domates Salçası Kampanyası.webp',
  '995-bamya-4': '/995/bamya-4-adet-995.webp',
  '995-sarimsak-tursusu-4': '/995/Sarımsak Turşusu Dev Kampanya Posteriyesi.webp',
  '995-bamya-tursusu-3': '/995/Bamya Turşusu Dev Kampanya.webp',
  '995-kornison-6': '/995/kornison-6-adet-995.webp',
  '995-garnitur-5': '/995/5 Kavanoz Garnitür Kampanyası.webp',
  '995-bezelye-5': '/995/Bezelye Şöleni_ Dev Kampanya.webp',
  '995-misir-5': '/995/misir-5-adet-995.webp',
  '995-menemen-4': '/995/menemen-4-adet-995.webp',
  '995-dogranmis-enginar-4': '/995/24-Kavanoz-Enginar-Kampanyası.webp',
  '995-kereviz-3': '/995/3 Adet Kereviz Dev Kampanya.png',
};

export function normalizeCampaign995AssetPath(raw: string): string {
  const trimmed = raw.trim();
  if (CAMPAIGN_995_LEGACY_PATH_ALIASES[trimmed]) {
    return CAMPAIGN_995_LEGACY_PATH_ALIASES[trimmed];
  }
  try {
    const decoded = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    const decodedPath = decoded
      .split('/')
      .map((segment, i) => (i === 0 ? segment : decodeURIComponent(segment)))
      .join('/');
    if (CAMPAIGN_995_LEGACY_PATH_ALIASES[decodedPath]) {
      return CAMPAIGN_995_LEGACY_PATH_ALIASES[decodedPath];
    }
  } catch {
    // leave trimmed
  }
  return trimmed;
}

export function encodePublicAssetPath(path: string): string {
  const trimmed = path.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const withLead = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const segments = withLead.split('/').filter(Boolean);
  if (segments.length === 0) return withLead;
  return `/${segments.map((segment) => encodeURIComponent(segment)).join('/')}`;
}

export function resolveCampaign995ImageUrl(
  slug: string,
  packageImageUrl: string | null | undefined,
  productImageUrl: string | null | undefined
): string | null {
  /** Bilinen kampanya SKU’larında seed/public dosyası öncelikli — DB’deki yanlış yollar 404 üretiyor. */
  const slugCanonical = CAMPAIGN_995_IMAGE_FALLBACK_BY_SLUG[slug];
  if (slugCanonical) {
    return encodePublicAssetPath(slugCanonical);
  }

  for (const raw of [packageImageUrl, productImageUrl]) {
    if (typeof raw === 'string' && raw.trim()) {
      return encodePublicAssetPath(normalizeCampaign995AssetPath(raw));
    }
  }
  return null;
}