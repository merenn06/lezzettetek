import { classifyMarketingTouch, isNonDirectChannel } from "./classify-channel";
import { isOrderSourceAttributionClientEnabled } from "./feature-flag";
import {
  normalizeReferrerHost,
  hostMatchesDomain,
} from "./host-match";
import { pickAllowedParamsFromSearchParams, sanitizeLandingPath } from "./sanitize";
import type {
  MarketingAttributionClientBundle,
  MarketingTouchSnapshot,
} from "./touch-types";
import { CLASSIFICATION_VERSION } from "./channels";
import { hasMetaAdvertisingConsent } from "@/lib/meta/consent";
import {
  clearMarketingAttributionStorage,
  isMarketingAttributionStoreExpired,
  readMarketingAttributionState,
  writeMarketingAttributionState,
} from "./marketing-attribution-storage";

export { clearMarketingAttributionStorage } from "./marketing-attribution-storage";
export { MARKETING_ATTRIBUTION_STORAGE_KEY } from "./marketing-attribution-storage";

function nowIso(): string {
  return new Date().toISOString();
}

function isInternalReferrer(referrer: string, siteHost: string): boolean {
  const host = normalizeReferrerHost(referrer);
  if (!host) return false;
  return hostMatchesDomain(host, siteHost);
}

export function buildTouchFromLocation(input: {
  href: string;
  referrer: string;
  siteHostname: string;
}): MarketingTouchSnapshot | null {
  let url: URL;
  try {
    url = new URL(input.href);
  } catch {
    return null;
  }

  const siteHost = input.siteHostname.toLowerCase();
  const internalRef = isInternalReferrer(input.referrer, siteHost);
  if (internalRef && !url.search) {
    return null;
  }

  const params = pickAllowedParamsFromSearchParams(url.searchParams);
  const referrerHost = normalizeReferrerHost(input.referrer);
  const { channel, ambiguous } = classifyMarketingTouch(params, referrerHost, {
    isInternalReferrer: internalRef && !Object.keys(params).length,
  });

  if (internalRef && !Object.keys(params).length) {
    return null;
  }

  return {
    ...params,
    channel,
    ambiguous,
    referrer_host: referrerHost,
    landing_path: sanitizeLandingPath(`${url.pathname}${url.search ? "?" + url.search : ""}`),
    observed_at: nowIso(),
  };
}

export function observeMarketingAttributionFromBrowser(input: {
  href: string;
  referrer: string;
}): void {
  if (!isOrderSourceAttributionClientEnabled()) return;
  if (!hasMetaAdvertisingConsent()) {
    clearMarketingAttributionStorage();
    return;
  }

  const siteHostname =
    typeof window !== "undefined" ? window.location.hostname : "";
  let state = readMarketingAttributionState();
  if (state && isMarketingAttributionStoreExpired(state)) {
    clearMarketingAttributionStorage();
    state = null;
  }

  const touch = buildTouchFromLocation({
    href: input.href,
    referrer: input.referrer,
    siteHostname,
  });

  if (!touch) return;

  const next = {
    version: CLASSIFICATION_VERSION,
    first_touch: state?.first_touch ?? touch,
    last_non_direct: state?.last_non_direct ?? null,
    updated_at: nowIso(),
  };

  if (isNonDirectChannel(touch.channel)) {
    next.last_non_direct = { ...touch };
  }

  writeMarketingAttributionState(next);
}

export function getMarketingAttributionBundleForCheckout(): MarketingAttributionClientBundle | null {
  if (!isOrderSourceAttributionClientEnabled()) return null;
  if (!hasMetaAdvertisingConsent()) return null;
  const state = readMarketingAttributionState();
  if (!state || isMarketingAttributionStoreExpired(state)) return null;
  return {
    version: state.version,
    first_touch: state.first_touch,
    last_non_direct: state.last_non_direct,
  };
}