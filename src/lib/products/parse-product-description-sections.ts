export type ProductDescriptionSection = {
  id: string;
  title: string;
  /** Accordion başlığı özet metni */
  body: string;
  /** formatProductContentReact için orijinal metin dilimi */
  richSource: string;
};

const LABELS: { id: string; title: string; pattern: RegExp }[] = [
  { id: 'ingredients', title: 'İçindekiler', pattern: /İçindekiler:/i },
  { id: 'net-weight', title: 'Net Ağırlık', pattern: /Net Ağırlık:/i },
  { id: 'drained-weight', title: 'Süzme Ağırlık', pattern: /Süzme Ağırlık:/i },
  { id: 'piece-count', title: 'Adet (yaklaşık)', pattern: /Adet \(yaklaşık\):/i },
  { id: 'jar-volume', title: 'Kavanoz Hacmi', pattern: /Kavanoz Hacmi:/i },
  { id: 'storage', title: 'Saklama Koşulları', pattern: /Saklama(?:\s+Koşulları)?:/i },
  { id: 'delivery', title: 'Teslimat Bilgileri', pattern: /Teslimat(?:\s+Bilgileri)?:/i },
];

function findLabelMatches(text: string) {
  const hits: { index: number; label: (typeof LABELS)[number]; matchLength: number }[] = [];
  for (const label of LABELS) {
    const match = label.pattern.exec(text);
    if (match?.index !== undefined) {
      hits.push({ index: match.index, label, matchLength: match[0].length });
    }
    label.pattern.lastIndex = 0;
  }
  hits.sort((a, b) => a.index - b.index);
  return hits;
}

/** Mevcut açıklama metninden accordion bölümleri üretir; boş bölümler atlanır. */
export function parseProductDescriptionSections(description: string | null | undefined): ProductDescriptionSection[] {
  if (!description?.trim()) return [];

  const text = description.trim().replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const matches = findLabelMatches(text);
  const sections: ProductDescriptionSection[] = [];

  if (matches.length === 0) {
    return [{ id: 'overview', title: 'Ürün Bilgileri', body: text, richSource: text }];
  }

  const intro = text.substring(0, matches[0].index).trim();
  if (intro) {
    sections.push({ id: 'overview', title: 'Ürün Bilgileri', body: intro, richSource: intro });
  }

  matches.forEach((hit, i) => {
    const valueStart = hit.index + hit.matchLength;
    const valueEnd = i + 1 < matches.length ? matches[i + 1].index : text.length;
    const body = text.substring(valueStart, valueEnd).trim();
    const richSource = text.substring(hit.index, valueEnd).trim();
    if (body) {
      sections.push({
        id: hit.label.id,
        title: hit.label.title,
        body,
        richSource: richSource || body,
      });
    }
  });

  return sections;
}