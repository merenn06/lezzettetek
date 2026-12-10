-- Sipariş kaynak attribution (admin raporlama; Meta CAPI tablosundan ayrı).
-- Backfill yok; yalnızca özellik açıkken yeni siparişler.

CREATE TABLE IF NOT EXISTS public.order_source_attribution (
  order_id uuid PRIMARY KEY REFERENCES public.orders (id) ON DELETE CASCADE,
  consent_granted boolean NOT NULL DEFAULT false,
  record_status text NOT NULL DEFAULT 'no_data',
  channel_primary text NOT NULL DEFAULT 'unknown',
  classification_version smallint NOT NULL DEFAULT 1,
  captured_at timestamptz NOT NULL DEFAULT now(),
  click_ids_expire_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  ft_channel text,
  ft_observed_at timestamptz,
  ft_referrer_host text,
  ft_landing_path text,
  ft_ambiguous boolean,
  ft_utm_source text,
  ft_utm_medium text,
  ft_utm_campaign text,
  ft_utm_content text,
  ft_utm_term text,
  ft_utm_id text,
  ft_campaign_id text,
  ft_campaign_name text,
  ft_adset_id text,
  ft_adset_name text,
  ft_adgroup_id text,
  ft_ad_id text,
  ft_ad_name text,
  ft_assetgroup_id text,
  ft_placement text,
  ft_site_source_name text,
  ft_network text,
  ft_device text,
  ft_gclid text,
  ft_gbraid text,
  ft_wbraid text,
  ft_fbclid text,

  lnd_channel text,
  lnd_observed_at timestamptz,
  lnd_referrer_host text,
  lnd_landing_path text,
  lnd_ambiguous boolean,
  lnd_utm_source text,
  lnd_utm_medium text,
  lnd_utm_campaign text,
  lnd_utm_content text,
  lnd_utm_term text,
  lnd_utm_id text,
  lnd_campaign_id text,
  lnd_campaign_name text,
  lnd_adset_id text,
  lnd_adset_name text,
  lnd_adgroup_id text,
  lnd_ad_id text,
  lnd_ad_name text,
  lnd_assetgroup_id text,
  lnd_placement text,
  lnd_site_source_name text,
  lnd_network text,
  lnd_device text,
  lnd_gclid text,
  lnd_gbraid text,
  lnd_wbraid text,
  lnd_fbclid text
);

COMMENT ON TABLE public.order_source_attribution IS
  'Checkout anı sipariş kaynak snapshot; service_role yazar; admin sunucu tarafı okur.';

CREATE INDEX IF NOT EXISTS order_source_attribution_channel_primary_idx
  ON public.order_source_attribution (channel_primary);

CREATE INDEX IF NOT EXISTS order_source_attribution_captured_at_idx
  ON public.order_source_attribution (captured_at DESC);

CREATE INDEX IF NOT EXISTS order_source_attribution_click_ids_expire_idx
  ON public.order_source_attribution (click_ids_expire_at)
  WHERE click_ids_expire_at IS NOT NULL;

ALTER TABLE public.order_source_attribution ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS order_source_attribution_deny_anon ON public.order_source_attribution;
CREATE POLICY order_source_attribution_deny_anon
  ON public.order_source_attribution
  FOR ALL
  TO anon
  USING (false)
  WITH CHECK (false);

DROP POLICY IF EXISTS order_source_attribution_deny_authenticated ON public.order_source_attribution;
CREATE POLICY order_source_attribution_deny_authenticated
  ON public.order_source_attribution
  FOR ALL
  TO authenticated
  USING (false)
  WITH CHECK (false);

REVOKE ALL ON TABLE public.order_source_attribution FROM PUBLIC;
REVOKE ALL ON TABLE public.order_source_attribution FROM anon;
REVOKE ALL ON TABLE public.order_source_attribution FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_source_attribution TO service_role;