import {
  extractHostnameFromUrl,
  isHostnameAllowedForProductionMeasurement,
  normalizeHostname,
  parseMeasurementHostAllowlist,
} from "./measurement-hosts";

function normalizeRequestHost(raw: string | null | undefined): string | null {
  if (!raw?.trim()) return null;
  const token = raw.trim().split(",")[0]?.trim() ?? "";
  if (!token) return null;
  if (token.includes("://")) {
    return extractHostnameFromUrl(token);
  }
  return normalizeHostname(token.split(":")[0] ?? token);
}

export type MetaMeasurementBlockReason =
  | "measurement_off"
  | "non_production_runtime"
  | "staging_mode"
  | "site_url_not_allowlisted"
  | "request_host_not_allowlisted"
  | "request_host_required"
  | "local_runtime_with_production_env"
  | "browser_host_not_allowlisted";

export type MetaMeasurementDeliveryContext = {
  /** HTTP Host / x-forwarded-host */
  requestHost?: string | null;
  /** Browser hostname (client only) */
  browserHostname?: string | null;
  eventSourceUrl?: string | null;
};

function getMeasurementMode(): string {
  return (process.env.META_MEASUREMENT_MODE ?? "production").trim().toLowerCase();
}

export function getServerMeasurementHostAllowlist(): string[] {
  return parseMeasurementHostAllowlist(
    process.env.META_MEASUREMENT_ALLOWED_HOSTS
  );
}

/** Client bundle — NEXT_PUBLIC_ ile aynı allowlist. */
export function getBrowserMeasurementHostAllowlist(): string[] {
  return parseMeasurementHostAllowlist(
    process.env.NEXT_PUBLIC_META_MEASUREMENT_ALLOWED_HOSTS ??
      process.env.META_MEASUREMENT_ALLOWED_HOSTS
  );
}

export function getConfiguredSiteHostname(): string | null {
  return extractHostnameFromUrl(process.env.NEXT_PUBLIC_SITE_URL);
}

function isLocalHostname(host: string | null | undefined): boolean {
  if (!host) return true;
  const h = host.toLowerCase();
  return (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "0.0.0.0" ||
    h.endsWith(".local")
  );
}

/**
 * Production Meta veri setine sunucu gönderimi.
 * event_source_url tek başına yeterli değil; runtime + site URL + istek host kontrolü.
 */
export function evaluateServerMetaMeasurementDelivery(
  context: MetaMeasurementDeliveryContext = {}
): { allowed: boolean; reason?: MetaMeasurementBlockReason } {
  const mode = getMeasurementMode();
  if (mode === "off") {
    return { allowed: false, reason: "measurement_off" };
  }
  if (mode === "staging") {
    return { allowed: false, reason: "staging_mode" };
  }

  if (process.env.NODE_ENV !== "production") {
    return { allowed: false, reason: "non_production_runtime" };
  }

  const siteHost = getConfiguredSiteHostname();

  if (isLocalHostname(siteHost)) {
    return { allowed: false, reason: "local_runtime_with_production_env" };
  }

  const requestHost = normalizeRequestHost(context.requestHost);

  if (!requestHost) {
    return { allowed: false, reason: "request_host_required" };
  }

  if (isLocalHostname(requestHost)) {
    return { allowed: false, reason: "local_runtime_with_production_env" };
  }

  if (process.env.META_MEASUREMENT_ALLOWLIST_ENABLED === "false") {
    return { allowed: true };
  }

  const allowlist = getServerMeasurementHostAllowlist();

  if (!siteHost || !isHostnameAllowedForProductionMeasurement(siteHost, allowlist)) {
    return { allowed: false, reason: "site_url_not_allowlisted" };
  }

  if (!isHostnameAllowedForProductionMeasurement(requestHost, allowlist)) {
    return { allowed: false, reason: "request_host_not_allowlisted" };
  }

  if (context.eventSourceUrl) {
    const eventHost = extractHostnameFromUrl(context.eventSourceUrl);
    if (eventHost && !isHostnameAllowedForProductionMeasurement(eventHost, allowlist)) {
      return { allowed: false, reason: "request_host_not_allowlisted" };
    }
  }

  return { allowed: true };
}

export function isBrowserMetaMeasurementHostAllowed(hostname?: string | null): boolean {
  const mode = (process.env.NEXT_PUBLIC_META_MEASUREMENT_MODE ??
    process.env.META_MEASUREMENT_MODE ??
    "production"
  )
    .trim()
    .toLowerCase();

  if (mode === "off" || mode === "staging") return false;

  if (process.env.NODE_ENV !== "production") {
    return false;
  }

  const host =
    hostname ??
    (typeof window !== "undefined" ? window.location.hostname : null);

  if (isLocalHostname(host)) return false;

  if (process.env.NEXT_PUBLIC_META_MEASUREMENT_ALLOWLIST_ENABLED === "false") {
    return true;
  }

  return isHostnameAllowedForProductionMeasurement(
    host,
    getBrowserMeasurementHostAllowlist()
  );
}

/** Production'da test_event_code asla kullanılmaz. */
export function resolveMetaTestEventCodeForSend(): string | null {
  if (process.env.NODE_ENV === "production") return null;
  const mode = getMeasurementMode();
  if (mode !== "staging") return null;
  const code = process.env.META_TEST_EVENT_CODE?.trim();
  return code || null;
}