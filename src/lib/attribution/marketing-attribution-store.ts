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
  type StoredMarketingAttributionState,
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

  const next = mergeAttributionTouchIntoState(state, touch);
  if (!next) return;

  writeMarketingAttributionState(next);
}

/** Mevcut pencere konumundan attribution yakala (consent event + route değişimi). */
export function captureMarketingAttributionFromCurrentPage(): void {
  if (typeof window === "undefined") return;
  observeMarketingAttributionFromBrowser({
    href: window.location.href,
    referrer: document.referrer ?? "",
  });
}

export function mergeAttributionTouchIntoState(
  state: StoredMarketingAttributionState | null,
  touch: MarketingTouchSnapshot | null
): StoredMarketingAttributionState | null {
  if (!touch) return null;

  const next: StoredMarketingAttributionState = {
    version: CLASSIFICATION_VERSION,
    first_touch: state?.first_touch ?? touch,
    last_non_direct: state?.last_non_direct ?? null,
    updated_at: nowIso(),
  };

  if (isNonDirectChannel(touch.channel)) {
    if (shouldSkipRedundantLastNonDirectUpdate(state?.last_non_direct ?? null, touch)) {
      return state;
    }
    next.last_non_direct = { ...touch };
  }

  return next;
}

function shouldSkipRedundantLastNonDirectUpdate(
  previous: MarketingTouchSnapshot | null,
  touch: MarketingTouchSnapshot
): boolean {
  if (!previous) return false;
  return attributionTouchIdentityKey(previous) === attributionTouchIdentityKey(touch);
}

/** Aynı landing tekrar capture — first/last bozulmasın (observed_at hariç). */
export function attributionTouchIdentityKey(touch: MarketingTouchSnapshot): string {
  const keys = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_content",
    "utm_term",
    "utm_id",
    "campaign_id",
    "campaign_name",
    "adset_id",
    "ad_id",
    "gclid",
    "gbraid",
    "wbraid",
    "fbclid",
    "channel",
    "referrer_host",
    "landing_path",
  ] as const;
  const parts: string[] = [];
  for (const key of keys) {
    const v = touch[key];
    parts.push(`${key}=${v ?? ""}`);
  }
  return parts.join("|");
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