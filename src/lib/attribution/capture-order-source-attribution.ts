import { isServerMarketingConsentGranted } from "@/lib/meta/consent-server";
import {
  CLASSIFICATION_VERSION,
  type OrderSourceChannel,
  type OrderSourceRecordStatus,
} from "./channels";
import { classifyMarketingTouch, resolveOrderChannelPrimary } from "./classify-channel";
import { isOrderSourceAttributionServerEnabled } from "./feature-flag";
import { normalizeReferrerHost } from "./host-match";
import {
  sanitizeAttributionScalar,
  sanitizeLandingPath,
} from "./sanitize";
import type {
  MarketingAttributionClientBundle,
  MarketingTouchSnapshot,
} from "./touch-types";
import { CLICK_ID_RETENTION_DAYS } from "./constants";
import { isOrderSourceAttributionServerRequestAllowed } from "./server-request-gate";

export type OrderSourceAttributionRowInput = {
  order_id: string;
  consent_granted: boolean;
  record_status: OrderSourceRecordStatus;
  channel_primary: OrderSourceChannel;
  classification_version: number;
  captured_at: string;
  click_ids_expire_at: string | null;
  ft_channel: OrderSourceChannel | null;
  lnd_channel: OrderSourceChannel | null;
  [key: string]: string | number | boolean | null;
};

function sanitizeTouch(
  touch: MarketingTouchSnapshot | null | undefined
): MarketingTouchSnapshot | null {
  if (!touch?.observed_at) return null;
  const params: Record<string, string | null> = {};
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
  ] as const;

  for (const key of keys) {
    params[key] = sanitizeAttributionScalar(key, touch[key]);
  }

  const referrer_host = normalizeReferrerHost(touch.referrer_host);
  const { channel, ambiguous } = classifyMarketingTouch(params, referrer_host, {
    isInternalReferrer: false,
  });

  return {
    ...params,
    channel,
    ambiguous: ambiguous || touch.ambiguous === true,
    referrer_host,
    landing_path: sanitizeLandingPath(touch.landing_path),
    observed_at: touch.observed_at,
  };
}

function touchToRowPrefix(
  prefix: "ft" | "lnd",
  touch: MarketingTouchSnapshot | null
): Record<string, string | OrderSourceChannel | boolean | null> {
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
  ] as const;

  const empty: Record<string, string | OrderSourceChannel | boolean | null> = {
    [`${prefix}_channel`]: null,
    [`${prefix}_observed_at`]: null,
    [`${prefix}_referrer_host`]: null,
    [`${prefix}_landing_path`]: null,
    [`${prefix}_ambiguous`]: null,
  };
  for (const key of keys) {
    empty[`${prefix}_${key}`] = null;
  }
  if (!touch) {
    return empty;
  }
  const row: Record<string, string | OrderSourceChannel | boolean | null> = {
    [`${prefix}_channel`]: touch.channel,
    [`${prefix}_observed_at`]: touch.observed_at,
    [`${prefix}_referrer_host`]: touch.referrer_host ?? null,
    [`${prefix}_landing_path`]: touch.landing_path ?? null,
    [`${prefix}_ambiguous`]: touch.ambiguous === true,
  };
  for (const key of keys) {
    row[`${prefix}_${key}`] = touch[key] ?? null;
  }
  return row;
}

function hasClickIds(touch: MarketingTouchSnapshot | null): boolean {
  if (!touch) return false;
  return Boolean(touch.gclid || touch.gbraid || touch.wbraid || touch.fbclid);
}

export function buildOrderSourceAttributionRow(
  orderId: string,
  bundle: MarketingAttributionClientBundle | null | undefined,
  consentGranted: boolean
): OrderSourceAttributionRowInput {
  const captured_at = new Date().toISOString();

  if (!consentGranted) {
    return {
      order_id: orderId,
      consent_granted: false,
      record_status: "consent_denied",
      channel_primary: "unknown",
      classification_version: CLASSIFICATION_VERSION,
      captured_at,
      click_ids_expire_at: null,
      ...touchToRowPrefix("ft", null),
      ...touchToRowPrefix("lnd", null),
    } as OrderSourceAttributionRowInput;
  }

  const ft = sanitizeTouch(bundle?.first_touch);
  const lnd = sanitizeTouch(bundle?.last_non_direct);
  const channel_primary = resolveOrderChannelPrimary({
    lastNonDirect: lnd?.channel,
    firstTouch: ft?.channel,
  });

  const hasData = Boolean(ft || lnd);
  const record_status: OrderSourceRecordStatus = hasData ? "saved" : "no_data";

  const clickExpire =
    hasClickIds(ft) || hasClickIds(lnd)
      ? new Date(
          Date.now() + CLICK_ID_RETENTION_DAYS * 24 * 60 * 60 * 1000
        ).toISOString()
      : null;

  return {
    order_id: orderId,
    consent_granted: true,
    record_status,
    channel_primary,
    classification_version: CLASSIFICATION_VERSION,
    captured_at,
    click_ids_expire_at: clickExpire,
    ...touchToRowPrefix("ft", ft),
    ...touchToRowPrefix("lnd", lnd),
  } as OrderSourceAttributionRowInput;
}

export function buildOrderSourcePersistFailedRow(
  orderId: string,
  consentGranted: boolean
): OrderSourceAttributionRowInput {
  const captured_at = new Date().toISOString();
  return {
    order_id: orderId,
    consent_granted: consentGranted,
    record_status: "persist_failed",
    channel_primary: "unknown",
    classification_version: CLASSIFICATION_VERSION,
    captured_at,
    click_ids_expire_at: null,
    ...touchToRowPrefix("ft", null),
    ...touchToRowPrefix("lnd", null),
  } as OrderSourceAttributionRowInput;
}

export function captureOrderSourceAttributionForOrder(input: {
  orderId: string;
  request: Request;
  clientBundle: MarketingAttributionClientBundle | null | undefined;
}): OrderSourceAttributionRowInput | null {
  if (!isOrderSourceAttributionServerEnabled()) {
    return null;
  }

  if (!isOrderSourceAttributionServerRequestAllowed(input.request)) {
    return null;
  }

  const consentGranted = isServerMarketingConsentGranted(input.request);
  return buildOrderSourceAttributionRow(input.orderId, input.clientBundle, consentGranted);
}