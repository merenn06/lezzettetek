/** Güvenli hostname eşleşmesi (suffix veya tam eşit). */
export function normalizeReferrerHost(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  try {
    const withProto = raw.includes("://") ? raw.trim() : `https://${raw.trim()}`;
    const host = new URL(withProto).hostname.toLowerCase();
    return host || null;
  } catch {
    const token = raw.trim().toLowerCase().split("/")[0]?.split(":")[0] ?? "";
    return token || null;
  }
}

export function hostMatchesDomain(hostname: string | null | undefined, domain: string): boolean {
  if (!hostname) return false;
  const h = hostname.toLowerCase();
  const d = domain.toLowerCase();
  return h === d || h.endsWith(`.${d}`);
}

export function hostMatchesAny(hostname: string | null | undefined, domains: string[]): boolean {
  if (!hostname) return false;
  return domains.some((d) => hostMatchesDomain(hostname, d));
}

const GOOGLE_REFERRER_DOMAINS = [
  "google.com",
  "google.com.tr",
  "google.co.uk",
  "google.de",
];

const SOCIAL_ORGANIC_DOMAINS = [
  "facebook.com",
  "fb.com",
  "instagram.com",
  "l.instagram.com",
  "tiktok.com",
  "twitter.com",
  "x.com",
  "linkedin.com",
  "pinterest.com",
  "youtube.com",
];

export function isGoogleSearchReferrer(host: string | null | undefined): boolean {
  return hostMatchesAny(host, GOOGLE_REFERRER_DOMAINS);
}

export function isOrganicSocialReferrer(host: string | null | undefined): boolean {
  return hostMatchesAny(host, SOCIAL_ORGANIC_DOMAINS);
}