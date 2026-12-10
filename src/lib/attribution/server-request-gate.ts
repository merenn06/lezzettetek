import { getServerMeasurementHostAllowlist } from "@/lib/meta/measurement-environment";
import {
  isHostnameAllowedForProductionMeasurement,
  normalizeHostname,
} from "@/lib/meta/measurement-hosts";

function requestHostFromHeaders(request: Request): string | null {
  const raw =
    request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const token = raw.trim().split(",")[0]?.trim() ?? "";
  if (!token) return null;
  return normalizeHostname(token.split(":")[0] ?? token);
}

function isLocalHostname(host: string | null): boolean {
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
 * Production'da checkout attribution yalnızca allowlist HTTP host üzerinden kabul edilir.
 * Varsayılan: lezzettetek.com, www.lezzettetek.com (Meta ölçüm allowlist ile aynı).
 */
export function isOrderSourceAttributionServerRequestAllowed(
  request: Request
): boolean {
  if (process.env.NODE_ENV !== "production") {
    return true;
  }

  const host = requestHostFromHeaders(request);
  if (isLocalHostname(host)) {
    return false;
  }

  const allowlist = getServerMeasurementHostAllowlist();
  return isHostnameAllowedForProductionMeasurement(host, allowlist);
}