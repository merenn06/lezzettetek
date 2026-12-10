export function isMissingOrderSourceAttributionRelationError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  if (msg.includes("order_source_attribution")) return true;
  if (error.code === "42P01") return true;
  if (error.code === "PGRST200" || error.code === "PGRST205") return true;
  return false;
}