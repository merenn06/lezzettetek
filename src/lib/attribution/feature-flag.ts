export function isOrderSourceAttributionServerEnabled(): boolean {
  return process.env.ORDER_SOURCE_ATTRIBUTION_ENABLED === "true";
}

function isLocalDevHostname(host: string): boolean {
  const h = host.toLowerCase();
  return h === "localhost" || h === "127.0.0.1" || h === "0.0.0.0" || h.endsWith(".local");
}

/** Production build'de localhost attribution kapalı; yalnızca NODE_ENV=development + explicit allow. */
export function isOrderSourceAttributionClientEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_ORDER_SOURCE_ATTRIBUTION_ENABLED !== "true") {
    return false;
  }
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (isLocalDevHostname(host)) {
      return (
        process.env.NODE_ENV === "development" &&
        process.env.NEXT_PUBLIC_ORDER_SOURCE_ATTRIBUTION_ALLOW_LOCALHOST === "true"
      );
    }
  }
  return true;
}

export function isOrderSourceAttributionAdminReadEnabled(): boolean {
  return isOrderSourceAttributionServerEnabled();
}