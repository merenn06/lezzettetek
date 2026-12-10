const MAX_LEN: Record<string, number> = {
  default: 512,
  utm: 256,
  clickId: 256,
  path: 2048,
  host: 253,
};

const ALLOWED_QUERY_KEYS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "utm_id",
  "campaign_id",
  "campaign_name",
  "adset_id",
  "adset_name",
  "adgroup_id",
  "ad_id",
  "ad_name",
  "assetgroup_id",
  "placement",
  "site_source_name",
  "network",
  "device",
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
]);

const BLOCKED_SUBSTRINGS = ["@", "token", "password", "secret"];

export function truncateField(
  value: string | null | undefined,
  max = MAX_LEN.default
): string | null {
  if (value == null) return null;
  const t = String(value).trim();
  if (!t) return null;
  return t.length > max ? t.slice(0, max) : t;
}

function isBlockedValue(value: string): boolean {
  const lower = value.toLowerCase();
  if (lower.includes("://") && lower.includes("@")) return true;
  return BLOCKED_SUBSTRINGS.some((s) => lower.includes(s));
}

export function sanitizeAttributionScalar(
  key: string,
  value: unknown
): string | null {
  if (value == null) return null;
  if (typeof value !== "string" && typeof value !== "number") return null;
  let s = String(value).trim();
  if (!s || isBlockedValue(s)) return null;
  const k = key.toLowerCase();
  if (!ALLOWED_QUERY_KEYS.has(k) && !k.startsWith("utm_")) return null;
  if (k.endsWith("_id") || k.includes("gclid") || k.includes("braid") || k === "fbclid") {
    return truncateField(s, MAX_LEN.clickId);
  }
  if (k.startsWith("utm_")) {
    return truncateField(s, MAX_LEN.utm);
  }
  return truncateField(s, MAX_LEN.default);
}

export function sanitizeLandingPath(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  const path = raw.trim();
  if (!path.startsWith("/")) return truncateField(path, MAX_LEN.path);
  if (path.includes("?")) {
    return truncateField(path.split("?")[0] ?? path, MAX_LEN.path);
  }
  return truncateField(path, MAX_LEN.path);
}

export function pickAllowedParamsFromSearchParams(
  params: URLSearchParams | Record<string, string | null | undefined>
): Record<string, string> {
  const out: Record<string, string> = {};
  const entries =
    params instanceof URLSearchParams
      ? [...params.entries()]
      : Object.entries(params);

  for (const [key, raw] of entries) {
    const lower = key.toLowerCase();
    if (!ALLOWED_QUERY_KEYS.has(lower) && !lower.startsWith("utm_")) continue;
    const v = sanitizeAttributionScalar(lower, raw);
    if (v) out[lower] = v;
  }
  return out;
}