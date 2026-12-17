export const CAMPAIGN_995_PRICE = 995;

/** Kampanyadan çıkarılan paketler. Kayıt silinmez; liste, detay ve satın alma kapalıdır. */
export const WITHDRAWN_CAMPAIGN_995_SLUGS = new Set(["995-enginar-damitma-4"]);

export function isWithdrawnCampaign995Slug(slug: string | null | undefined): boolean {
  return Boolean(slug && WITHDRAWN_CAMPAIGN_995_SLUGS.has(slug));
}

export function campaign995DetailPath(slug: string): string {
  return `/995-kampanyasi/${slug}`;
}

export type Campaign995CategoryId = 'reklam' | 'tursu' | 'klasik' | 'ozel';

export type Campaign995Section = {
  id: Campaign995CategoryId;
  anchorId: string;
  title: string;
  subtitle?: string;
};

export const CAMPAIGN_995_SECTIONS: Campaign995Section[] = [
  {
    id: 'reklam',
    anchorId: 'kampanya-paketleri',
    title: 'REKLAMDAKİ FIRSATLAR',
    subtitle: 'Reklamda gördüğün paketler burada — hepsi aynı fiyat.',
  },
  {
    id: 'tursu',
    anchorId: 'tursu-sevenlere',
    title: 'TURŞU SEVENLERE',
  },
  {
    id: 'klasik',
    anchorId: 'sofranin-klasikleri',
    title: 'SOFRANIN KLASİKLERİ',
  },
  {
    id: 'ozel',
    anchorId: 'ozel-lezzetler',
    title: 'ÖZEL LEZZETLER',
  },
];
