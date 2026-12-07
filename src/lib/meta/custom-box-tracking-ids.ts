import type { StoredCustomBox } from '@/types/custom-box';

type BoxLineForMeta = {
  boxProductId: string;
  sourceProductId?: string | null;
  quantity: number;
};

/** Meta katalog ID: products.id (source_product_id); Purchase ile aynı standart. */
export function resolveMetaCatalogProductId(line: BoxLineForMeta): string | null {
  const source = line.sourceProductId?.trim();
  if (source) return source;
  return null;
}

export function metaContentIdsFromCustomBoxLines(
  lines: BoxLineForMeta[]
): string[] {
  const ids: string[] = [];
  for (const line of lines) {
    const catalogId = resolveMetaCatalogProductId(line);
    if (!catalogId) continue;
    for (let i = 0; i < Math.max(1, line.quantity); i++) {
      ids.push(catalogId);
    }
  }
  return ids;
}

export function metaContentIdsFromCustomBoxes(boxes: StoredCustomBox[]): string[] {
  return boxes.flatMap((box) => metaContentIdsFromCustomBoxLines(box.lines));
}

export function metaUniqueContentIds(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))];
}