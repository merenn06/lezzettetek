import { V2_APPROVED_JAR_CATALOG } from './v2-approved-catalog-data';

export type BoxSizeMarketing = {
  familyName: string;
  jarTitle: string;
  subtitle: string;
  topBadge: string | null;
};

const MARKETING_BY_CAPACITY: Record<3 | 6 | 12, Omit<BoxSizeMarketing, 'topBadge'>> = {
  3: {
    familyName: 'Çekirdek Aile',
    jarTitle: '3 Kavanoz',
    subtitle: 'Küçük sofralara büyük lezzetler.',
  },
  6: {
    familyName: 'Geniş Aile',
    jarTitle: '6 Kavanoz',
    subtitle: 'Ailece paylaşmanın en lezzetli hali.',
  },
  12: {
    familyName: 'Aile Ziyafeti',
    jarTitle: '12 Kavanoz',
    subtitle: 'Kalabalık sofralara bereket.',
  },
};

/** Onaylı tier + önizleme tekli fiyatlarıyla 12’li kutunun ortalama birim avantajı. */
export function isTwelveJarBestUnitValue(): boolean {
  let avg3 = 0;
  let avg6 = 0;
  let avg12 = 0;
  let n = 0;

  for (const row of V2_APPROVED_JAR_CATALOG) {
    if (row.physicalBoxBlocked || !row.tier || row.previewRetailPrice == null) continue;
    const retail = row.previewRetailPrice;
    if (retail <= 0) continue;
    avg3 += (retail - row.tier.price3) / retail;
    avg6 += (retail - row.tier.price6) / retail;
    avg12 += (retail - row.tier.price12) / retail;
    n += 1;
  }

  if (n === 0) return true;
  avg3 /= n;
  avg6 /= n;
  avg12 /= n;
  return avg12 >= avg6 - 0.0001 && avg12 >= avg3 - 0.0001;
}

const twelveBestValue = isTwelveJarBestUnitValue();

export function getBoxSizeMarketing(capacity: number): BoxSizeMarketing {
  const base = MARKETING_BY_CAPACITY[capacity as 3 | 6 | 12];
  if (!base) {
    return {
      familyName: `${capacity} Kavanoz`,
      jarTitle: `${capacity} Kavanoz`,
      subtitle: '',
      topBadge: null,
    };
  }

  let topBadge: string | null = null;
  if (capacity === 6) topBadge = 'Önerilen Seçim';
  if (capacity === 12 && twelveBestValue) topBadge = 'En Avantajlı Seçim';

  return { ...base, topBadge };
}

export function getCustomBoxSizeCartLabel(capacity: number): string {
  const m = getBoxSizeMarketing(capacity);
  return `${m.familyName} — ${m.jarTitle}`;
}

export function getCustomBoxSummaryHeading(capacity: number): string {
  const m = getBoxSizeMarketing(capacity);
  return `${m.familyName} Kutunuz`;
}