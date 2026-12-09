/** Production ölçüm allowlist — tek-lezzet.com kullanılmaz. */
export const META_PRODUCTION_MEASUREMENT_HOSTS = [
  "lezzettetek.com",
  "www.lezzettetek.com",
] as const;

export function parseMeasurementHostAllowlist(
  raw: string | null | undefined
): string[] {
  if (!raw?.trim()) {
    return [...META_PRODUCTION_MEASUREMENT_HOSTS];
  }
  return raw
    .split(",")
    .map((h) => normalizeHostname(h))
    .filter(Boolean);
}

export function normalizeHostname(host: string): string {
  return host.trim().toLowerCase().replace(/\.$/, "");
}

export function isHostnameAllowedForProductionMeasurement(
  hostname: string | null | undefined,
  allowlist: string[]
): boolean {
  const host = hostname ? normalizeHostname(hostname) : "";
  if (!host) return false;
  return allowlist.some((allowed) => host === normalizeHostname(allowed));
}

export function extractHostnameFromUrl(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;
  try {
    return normalizeHostname(new URL(url.trim()).hostname);
  } catch {
    return null;
  }
}