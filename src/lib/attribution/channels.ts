export const ORDER_SOURCE_CHANNELS = [
  "google_ads",
  "meta_ads",
  "organic_google",
  "organic_social",
  "whatsapp",
  "other_paid",
  "referral",
  "direct",
  "unknown",
] as const;

export type OrderSourceChannel = (typeof ORDER_SOURCE_CHANNELS)[number];

export const ORDER_SOURCE_RECORD_STATUSES = [
  "saved",
  "persist_failed",
  "consent_denied",
  "feature_disabled",
  "no_data",
] as const;

export type OrderSourceRecordStatus = (typeof ORDER_SOURCE_RECORD_STATUSES)[number];

export const CLASSIFICATION_VERSION = 1;