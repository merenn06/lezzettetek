import type { OrderSourceChannel } from "./channels";
import {
  isGoogleSearchReferrer,
  isOrganicSocialReferrer,
  normalizeReferrerHost,
} from "./host-match";
import type { MarketingTouchParams } from "./touch-types";

const GOOGLE_PAID_MEDIUMS = new Set(["cpc", "ppc", "paidsearch", "paid_search"]);
const META_SOURCES = new Set(["facebook", "fb", "instagram", "ig", "meta"]);
const META_PAID_MEDIUMS = new Set([
  "paid_social",
  "paid-social",
  "paidsocial",
  "cpc",
  "ppc",
  "paid",
]);
const GENERIC_PAID_MEDIUMS = new Set([
  "cpc",
  "ppc",
  "paid",
  "paid_social",
  "paid-social",
  "display",
  "banner",
  "cpm",
  "cpv",
  "video",
  "retargeting",
]);

function norm(v: string | null | undefined): string {
  return (v ?? "").trim().toLowerCase();
}

function hasGoogleClickId(p: MarketingTouchParams): boolean {
  return Boolean(p.gclid?.trim() || p.gbraid?.trim() || p.wbraid?.trim());
}

function resolveMetaUtmSource(p: MarketingTouchParams): string {
  const src = norm(p.utm_source);
  const site = norm(p.site_source_name);
  if (META_SOURCES.has(src)) return src;
  if (site === "ig" || site === "instagram") return "instagram";
  if (site === "fb" || site === "facebook") return "facebook";
  if (META_SOURCES.has(site)) return site;
  return src;
}

function hasMetaPaidUtm(p: MarketingTouchParams): boolean {
  const src = resolveMetaUtmSource(p);
  const medium = norm(p.utm_medium);
  const site = norm(p.site_source_name);
  const metaOrigin =
    META_SOURCES.has(src) ||
    site === "ig" ||
    site === "instagram" ||
    site === "fb" ||
    site === "facebook";
  if (!metaOrigin) return false;
  if (META_PAID_MEDIUMS.has(medium)) return true;
  if ((p.adset_id || p.ad_id || p.campaign_id) && (META_PAID_MEDIUMS.has(medium) || p.placement)) {
    return true;
  }
  return false;
}

function hasGooglePaidUtm(p: MarketingTouchParams): boolean {
  const src = norm(p.utm_source);
  const medium = norm(p.utm_medium);
  if (src === "google" && GOOGLE_PAID_MEDIUMS.has(medium)) return true;
  if (src === "googleads" || src === "google_ads") return true;
  return false;
}

function isWhatsappUtm(p: MarketingTouchParams): boolean {
  const src = norm(p.utm_source);
  const medium = norm(p.utm_medium);
  return src === "whatsapp" || medium === "whatsapp" || src === "wa";
}

function hasOtherPaidUtm(p: MarketingTouchParams): boolean {
  const medium = norm(p.utm_medium);
  if (!GENERIC_PAID_MEDIUMS.has(medium)) return false;
  if (hasGooglePaidUtm(p) || hasMetaPaidUtm(p)) return false;
  return true;
}

export type ClassifyChannelResult = {
  channel: OrderSourceChannel;
  ambiguous: boolean;
};

/**
 * fbclid / _fbc / _fbp tek başına Meta Ads sayılmaz.
 */
export function classifyMarketingTouch(
  params: MarketingTouchParams,
  referrerHost: string | null | undefined,
  options?: { isInternalReferrer?: boolean }
): ClassifyChannelResult {
  if (options?.isInternalReferrer) {
    return { channel: "direct", ambiguous: false };
  }

  const googlePaid = hasGoogleClickId(params) || hasGooglePaidUtm(params);
  const metaPaid = hasMetaPaidUtm(params);
  const whatsapp = isWhatsappUtm(params);
  const otherPaid = hasOtherPaidUtm(params);

  const paidHits = [googlePaid, metaPaid, whatsapp, otherPaid].filter(Boolean).length;
  if (googlePaid && metaPaid) {
    return { channel: "unknown", ambiguous: true };
  }
  if (paidHits > 1 && !(whatsapp && !googlePaid && !metaPaid)) {
    if (whatsapp && (googlePaid || metaPaid)) {
      return { channel: "unknown", ambiguous: true };
    }
  }

  if (googlePaid) return { channel: "google_ads", ambiguous: false };
  if (metaPaid) return { channel: "meta_ads", ambiguous: false };
  if (whatsapp) return { channel: "whatsapp", ambiguous: false };
  if (otherPaid) return { channel: "other_paid", ambiguous: false };

  const refHost = normalizeReferrerHost(referrerHost);

  if (isGoogleSearchReferrer(refHost)) {
    return { channel: "organic_google", ambiguous: false };
  }
  if (isOrganicSocialReferrer(refHost)) {
    return { channel: "organic_social", ambiguous: false };
  }

  const ref = norm(refHost ?? "");
  if (ref && !options?.isInternalReferrer) {
    return { channel: "referral", ambiguous: false };
  }

  const hasAnyParam = Object.values(params).some((v) => Boolean(v?.trim?.() ?? v));
  if (!ref && !hasAnyParam) {
    return { channel: "direct", ambiguous: false };
  }

  if (hasAnyParam && norm(params.fbclid)) {
    return { channel: "unknown", ambiguous: true };
  }

  return { channel: "unknown", ambiguous: false };
}

export function isNonDirectChannel(channel: OrderSourceChannel): boolean {
  return channel !== "direct" && channel !== "unknown";
}

export function resolveOrderChannelPrimary(input: {
  lastNonDirect: OrderSourceChannel | null | undefined;
  firstTouch: OrderSourceChannel | null | undefined;
}): OrderSourceChannel {
  if (input.lastNonDirect && isNonDirectChannel(input.lastNonDirect)) {
    return input.lastNonDirect;
  }
  if (input.firstTouch && isNonDirectChannel(input.firstTouch)) {
    return input.firstTouch;
  }
  if (input.lastNonDirect === "direct" || input.firstTouch === "direct") {
    return "direct";
  }
  return "unknown";
}