import { isIP } from "node:net";

export type MetaClientIpSanitizeResult =
  | { ok: true; ip: string }
  | { ok: false; reason: string };

function isPrivateOrNonRoutableIp(ip: string): boolean {
  if (ip === "::1") return true;
  if (ip.startsWith("fe80:") || ip.startsWith("fc") || ip.startsWith("fd")) return true;

  if (isIP(ip) === 4) {
    const parts = ip.split(".").map((p) => Number(p));
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }

  return false;
}

/** Drops private/local IPs; never blocks the whole CAPI event. */
export function sanitizeMetaClientIp(
  value: string | null | undefined
): MetaClientIpSanitizeResult {
  const raw = value?.trim();
  if (!raw) return { ok: false, reason: "missing" };

  const ip = raw.split(",")[0]?.trim() ?? "";
  if (!ip || isIP(ip) === 0) {
    return { ok: false, reason: "invalid_format" };
  }
  if (isPrivateOrNonRoutableIp(ip)) {
    return { ok: false, reason: "private_or_local" };
  }

  return { ok: true, ip };
}