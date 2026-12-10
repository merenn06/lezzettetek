/** DB cleanup ile null yapılan click ID sütunları (kanal/UTM korunur). */
export const ORDER_SOURCE_CLICK_ID_COLUMNS = [
  "ft_gclid",
  "ft_gbraid",
  "ft_wbraid",
  "ft_fbclid",
  "lnd_gclid",
  "lnd_gbraid",
  "lnd_wbraid",
  "lnd_fbclid",
] as const;

export type RowWithClickIds = Partial<Record<(typeof ORDER_SOURCE_CLICK_ID_COLUMNS)[number], string | null>> & {
  click_ids_expire_at?: string | null;
};

export function shouldScrubClickIdsFromRow(
  row: RowWithClickIds,
  nowMs = Date.now()
): boolean {
  const exp = row.click_ids_expire_at;
  if (!exp) return false;
  const ts = Date.parse(exp);
  if (Number.isNaN(ts) || ts >= nowMs) return false;
  return ORDER_SOURCE_CLICK_ID_COLUMNS.some((col) => Boolean(row[col]));
}

export function scrubClickIdsFromRow<T extends RowWithClickIds>(row: T): T {
  const next = { ...row };
  for (const col of ORDER_SOURCE_CLICK_ID_COLUMNS) {
    next[col] = null;
  }
  return next;
}