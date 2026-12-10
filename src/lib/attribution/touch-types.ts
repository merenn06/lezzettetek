import type { OrderSourceChannel } from "./channels";

export type MarketingTouchParams = {
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_content?: string | null;
  utm_term?: string | null;
  utm_id?: string | null;
  campaign_id?: string | null;
  campaign_name?: string | null;
  adset_id?: string | null;
  adset_name?: string | null;
  adgroup_id?: string | null;
  ad_id?: string | null;
  ad_name?: string | null;
  assetgroup_id?: string | null;
  placement?: string | null;
  site_source_name?: string | null;
  network?: string | null;
  device?: string | null;
  gclid?: string | null;
  gbraid?: string | null;
  wbraid?: string | null;
  fbclid?: string | null;
};

export type MarketingTouchSnapshot = MarketingTouchParams & {
  channel: OrderSourceChannel;
  referrer_host?: string | null;
  landing_path?: string | null;
  observed_at: string;
  ambiguous?: boolean;
};

export type MarketingAttributionClientBundle = {
  version: number;
  first_touch: MarketingTouchSnapshot | null;
  last_non_direct: MarketingTouchSnapshot | null;
};