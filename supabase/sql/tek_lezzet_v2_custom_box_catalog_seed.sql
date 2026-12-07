-- =============================================================================
-- Tek Lezzet V2 — custom_box_products katalog seed (36 tekli SKU)
-- Önkoşul: migration 20260405–20260408 (tablo + nullable unit_jar_price + roller).
-- Tekrar çalıştırılabilir: mevcut satırlarda fiyat alanlarına DOKUNMAZ.
-- products.stock DEĞİŞMEZ. custom_box_settings varsayılan kapalı korunur.
-- 1 L damıtma suyu: is_enabled=false (fiziksel kutu onayı bekleniyor).
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '120s';

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_box_products'
  ) THEN
    RAISE EXCEPTION 'preflight_failed: custom_box_products yok — önce migration 20260405+';
  END IF;
END $$;

-- Kutu sistemi global anahtar: yalnızca yoksa false ile oluştur (açık kaydı ezme).
INSERT INTO public.custom_box_settings (id, is_enabled)
VALUES (1, false)
ON CONFLICT (id) DO NOTHING;

CREATE TEMP TABLE _v2_catalog_seed (
  source_product_id uuid PRIMARY KEY,
  slug text NOT NULL,
  sort_order int NOT NULL,
  force_disabled boolean NOT NULL DEFAULT false
) ON COMMIT DROP;

INSERT INTO _v2_catalog_seed (source_product_id, slug, sort_order, force_disabled)
VALUES
  ('2e165069-1caf-49b2-aef2-a3bc2aa5d2e7'::uuid, 'urun-ithal-enginar', 10, false),
  ('d1870dec-23c6-49bf-bd12-d81e7f5aefcb'::uuid, 'urun-kucuk-enginar-ithal', 20, false),
  ('1701604c-5e02-4d30-86c3-a9a8f23f4cd1'::uuid, 'urun-besli-enginar', 30, false),
  ('f94a9b17-f6d7-4fcd-b20a-4ebb0a69317e'::uuid, 'urun-tek-enginar', 40, false),
  ('ea1a19ad-f1c6-48a1-9e87-997e6970eec3'::uuid, 'byk-sapsz-enginar-kalbi', 50, false),
  ('d81b60e4-770c-4db9-8904-859534233340'::uuid, 'urun-buyuk-sapli-kalp', 60, false),
  ('36dc64a4-581e-478a-8379-789921516515'::uuid, 'urun-sapsiz-kalp', 70, false),
  ('bcbef6a8-6bb8-46a3-8048-3b37f1ffffd3'::uuid, 'dogranmis_enginar', 80, false),
  ('106dcb15-bf8e-433f-8abc-356348580231'::uuid, 'urun-tekli-kucuk-baklali-enginar', 90, false),
  ('6bed357b-3db5-46d5-9b7c-d5c7aaf7944f'::uuid, 'urun-tekli-buyuk-baklali-enginar', 100, false),
  ('0b30e100-e487-4352-9aba-7b2d395e60b1'::uuid, 'tekli-enginar-salatasi', 110, false),
  ('75756e49-1644-4aa2-a9c7-cbbb9a5cc8c5'::uuid, 'urun-tekli-enginar-kalbi-salatasi', 120, false),
  ('6d0ae88b-7ad2-43db-b740-13d5ca22a00c'::uuid, 'urun-tekli-marine-enginar', 130, false),
  ('5c7dfe5c-957d-4503-a9fe-d5b2daa0a465'::uuid, 'urun-tekli-korili-marine-enginar', 140, false),
  ('3820f2a4-3877-4345-a29b-fc2c3a03831c'::uuid, 'urun-tekli-isli-enginar-kalbi', 150, false),
  ('f96e0573-3ebe-44fb-aebd-97647cd5ca3c'::uuid, 'urun-enginar-damitma-suyu-1lt', 160, true),
  ('cd122fbb-3f97-4406-889f-971267b4d5f0'::uuid, 'urun-tombul-bamya', 170, false),
  ('0c5f4580-0d36-4157-ba3e-36d8f4005058'::uuid, 'urun-kereviz', 180, false),
  ('aa1de384-fa8d-4ef7-a261-700efbf9e7b3'::uuid, 'urun-domates-sos', 190, false),
  ('f599705f-7b36-4c35-bd00-33ff520bb6a5'::uuid, 'urun-domates-biber-sos', 200, false),
  ('bdff42a1-6b57-400d-a94b-5c517fd53f30'::uuid, 'urun-kapya-biberli-domates-salcasi', 210, false),
  ('b0929606-f857-4342-83ed-a8510342bbe1'::uuid, 'urun-garnitur', 220, false),
  ('4c575803-b69a-47fd-8b39-cca66afc4469'::uuid, 'urun-bezelye', 230, false),
  ('80838c61-bf6c-4d4c-9152-c1cbd709e55c'::uuid, 'urun-tekli-misir', 240, false),
  ('83a162ef-608b-40e7-8e7c-bf1eef5c1d2d'::uuid, 'urun-teklibakla', 250, false),
  ('d150a574-db38-48f3-8328-6bdeff2f20a9'::uuid, 'urun-sarimsak', 260, false),
  ('03e6c652-be4f-4b1d-80a5-483dfba37910'::uuid, 'urun-borulce', 270, false),
  ('09cbeddc-86c5-4599-a255-19b2c253bd40'::uuid, 'urun-sevketibostan', 280, false),
  ('d362b3a4-a044-4a45-a408-e04d45ccbf1e'::uuid, 'urun-tekli-bamya-tursusu', 290, false),
  ('87dc7a4d-1e1e-4c4a-9c8b-f918eff31f6e'::uuid, 'urun-tekli-erik-tursusu', 300, false),
  ('b5e01373-9abb-49d7-8523-586c381849c9'::uuid, 'urun-tekli-pancar-tursusu', 310, false),
  ('b6069981-ae14-4315-8ce0-dd11a57fc3aa'::uuid, 'urun-tekli-karisik-tursu', 320, false),
  ('0cde0909-329f-4895-9bf3-ae9c52c612ab'::uuid, 'urun-tekli-ceyhan-aci-biber-tursusu', 330, false),
  ('65872265-e237-4c66-9da7-ff4c24a27894'::uuid, 'urun-tekli-jalapeno-tursusu', 340, false),
  ('121d4e3e-e5eb-49cc-a1bf-30d01928d3bd'::uuid, 'urun-tekli-kornison-tursusu', 350, false),
  ('b6417bbe-501b-4aca-abf3-f5a4cd517205'::uuid, 'urun-tekli-sarimsak-tursusu', 360, false);

DO $$
DECLARE missing int;
BEGIN
  SELECT COUNT(*) INTO missing
  FROM _v2_catalog_seed s
  LEFT JOIN public.products p ON p.id = s.source_product_id AND p.sales_channel = 'retail'
  WHERE p.id IS NULL OR p.slug IS DISTINCT FROM s.slug;
  IF missing > 0 THEN
    RAISE EXCEPTION 'preflight_failed: % uuid/slug retail eşleşmesi bozuk', missing;
  END IF;
END $$;

-- Özet (mevcut katalog varsa say)
SELECT 'before_seed' AS phase,
       COUNT(*) AS existing_catalog_rows
FROM public.custom_box_products cbp
JOIN _v2_catalog_seed s ON s.source_product_id = cbp.source_product_id;

INSERT INTO public.custom_box_products (
  is_enabled,
  sort_order,
  display_name,
  gramaj,
  unit_jar_price,
  price_3,
  price_6,
  price_12,
  target_net_amount,
  image_url,
  source_product_id,
  uses_source_stock,
  dedicated_stock,
  allowed_capacities,
  product_role,
  counts_toward_box_capacity
)
SELECT
  CASE
    WHEN s.force_disabled THEN false
    WHEN COALESCE(p.stock, 0) <= 0 THEN false
    ELSE false
  END AS is_enabled,
  s.sort_order,
  trim(p.name) AS display_name,
  NULL::text AS gramaj,
  NULL::numeric AS unit_jar_price,
  NULL::numeric AS price_3,
  NULL::numeric AS price_6,
  NULL::numeric AS price_12,
  NULL::numeric AS target_net_amount,
  NULL::text AS image_url,
  s.source_product_id,
  true AS uses_source_stock,
  NULL::int AS dedicated_stock,
  CASE WHEN s.force_disabled THEN ARRAY[]::int[] ELSE ARRAY[3, 6, 12] END AS allowed_capacities,
  'jar'::text AS product_role,
  CASE WHEN s.force_disabled THEN false ELSE true END AS counts_toward_box_capacity
FROM _v2_catalog_seed s
JOIN public.products p ON p.id = s.source_product_id
ON CONFLICT (source_product_id) WHERE source_product_id IS NOT NULL
DO UPDATE SET
  uses_source_stock = true,
  product_role = 'jar',
  sort_order = EXCLUDED.sort_order,
  display_name = EXCLUDED.display_name,
  counts_toward_box_capacity = CASE
    WHEN cardinality(EXCLUDED.allowed_capacities) = 0 THEN false
    ELSE custom_box_products.counts_toward_box_capacity
  END,
  allowed_capacities = CASE
    WHEN cardinality(EXCLUDED.allowed_capacities) = 0 THEN ARRAY[]::int[]
    ELSE custom_box_products.allowed_capacities
  END,
  is_enabled = CASE
    WHEN cardinality(EXCLUDED.allowed_capacities) = 0 THEN false
    WHEN COALESCE(
      (SELECT pr.stock FROM public.products pr WHERE pr.id = custom_box_products.source_product_id),
      0
    ) <= 0 THEN false
    ELSE custom_box_products.is_enabled
  END,
  updated_at = now();

-- Fiyat kolonları ON CONFLICT'te güncellenmez (price_3/6/12, target_net_amount, unit_jar_price).

DO $$
DECLARE matched int;
BEGIN
  SELECT COUNT(*) INTO matched
  FROM public.custom_box_products cbp
  JOIN _v2_catalog_seed s ON s.source_product_id = cbp.source_product_id;
  IF matched <> 36 THEN
    RAISE EXCEPTION 'verify_failed: expected 36 catalog rows, got %', matched;
  END IF;
END $$;

SELECT
  p.slug,
  p.stock AS retail_stock,
  cbp.is_enabled,
  cbp.uses_source_stock,
  cbp.allowed_capacities,
  cbp.price_3,
  cbp.price_6,
  cbp.price_12,
  cbp.target_net_amount
FROM _v2_catalog_seed s
JOIN public.products p ON p.id = s.source_product_id
JOIN public.custom_box_products cbp ON cbp.source_product_id = s.source_product_id
ORDER BY s.sort_order;

COMMIT;
