-- =============================================================================
-- Tek Lezzet V2 — custom_box_products tier fiyatları (36 SKU)
-- Önkoşul: migration 20260405–20260409 uygulanmış; her source_product_id için
--           custom_box_products satırı admin katalogdan eklenmiş olmalı.
-- ÇALIŞTIRMA: Migration + tek_lezzet_v2_custom_box_catalog_seed.sql sonrası.
-- 36 satır × price_3/6/12 = 108 kutu birim fiyatı + 36 target_net_amount.
-- products.price BU DOSYADA DEĞİŞMEZ (ayrı: tek_lezzet_v2_retail_product_prices_post_go_live.sql).
-- Damıtılmış enginar suyu 1 L (f96e0573-…) → kutu ambalaj fiziksel uygunluk ayrı onay.
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '120s';

BEGIN;

-- ── Şema ön kontrol ──
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'custom_box_products'
  ) THEN
    RAISE EXCEPTION 'preflight_failed: custom_box_products tablosu yok';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'custom_box_products' AND column_name = 'price_3'
  ) THEN
    RAISE EXCEPTION 'preflight_failed: price_3 kolonu yok — migration 20260409 uygulayın';
  END IF;
END $$;

CREATE TEMP TABLE _v2_tier_seed (
  source_product_id uuid PRIMARY KEY,
  price_3 numeric(12,2) NOT NULL,
  price_6 numeric(12,2) NOT NULL,
  price_12 numeric(12,2) NOT NULL,
  target_net_amount numeric(12,2) NOT NULL
) ON COMMIT DROP;

INSERT INTO _v2_tier_seed (source_product_id, price_3, price_6, price_12, target_net_amount)
VALUES
  ('2e165069-1caf-49b2-aef2-a3bc2aa5d2e7'::uuid, 505, 495, 475, 320),
  ('d1870dec-23c6-49bf-bd12-d81e7f5aefcb'::uuid, 415, 400, 380, 250),
  ('1701604c-5e02-4d30-86c3-a9a8f23f4cd1'::uuid, 360, 350, 325, 210),
  ('f94a9b17-f6d7-4fcd-b20a-4ebb0a69317e'::uuid, 305, 295, 275, 170),
  ('ea1a19ad-f1c6-48a1-9e87-997e6970eec3'::uuid, 545, 535, 515, 350),
  ('d81b60e4-770c-4db9-8904-859534233340'::uuid, 545, 535, 515, 350),
  ('36dc64a4-581e-478a-8379-789921516515'::uuid, 440, 430, 405, 270),
  ('bcbef6a8-6bb8-46a3-8048-3b37f1ffffd3'::uuid, 320, 310, 285, 180),
  ('106dcb15-bf8e-433f-8abc-356348580231'::uuid, 440, 430, 405, 270),
  ('6bed357b-3db5-46d5-9b7c-d5c7aaf7944f'::uuid, 440, 430, 405, 270),
  ('0b30e100-e487-4352-9aba-7b2d395e60b1'::uuid, 335, 320, 300, 190),
  ('75756e49-1644-4aa2-a9c7-cbbb9a5cc8c5'::uuid, 335, 320, 300, 190),
  ('6d0ae88b-7ad2-43db-b740-13d5ca22a00c'::uuid, 335, 320, 300, 190),
  ('5c7dfe5c-957d-4503-a9fe-d5b2daa0a465'::uuid, 335, 320, 300, 190),
  ('3820f2a4-3877-4345-a29b-fc2c3a03831c'::uuid, 335, 320, 300, 190),
  ('f96e0573-3ebe-44fb-aebd-97647cd5ca3c'::uuid, 280, 270, 245, 150),
  ('cd122fbb-3f97-4406-889f-971267b4d5f0'::uuid, 280, 270, 245, 150),
  ('0c5f4580-0d36-4157-ba3e-36d8f4005058'::uuid, 315, 300, 280, 175),
  ('aa1de384-fa8d-4ef7-a261-700efbf9e7b3'::uuid, 255, 240, 220, 130),
  ('f599705f-7b36-4c35-bd00-33ff520bb6a5'::uuid, 280, 270, 245, 150),
  ('bdff42a1-6b57-400d-a94b-5c517fd53f30'::uuid, 225, 215, 195, 110),
  ('b0929606-f857-4342-83ed-a8510342bbe1'::uuid, 225, 215, 195, 110),
  ('4c575803-b69a-47fd-8b39-cca66afc4469'::uuid, 225, 215, 195, 110),
  ('80838c61-bf6c-4d4c-9152-c1cbd709e55c'::uuid, 215, 200, 180, 100),
  ('83a162ef-608b-40e7-8e7c-bf1eef5c1d2d'::uuid, 280, 270, 245, 150),
  ('d150a574-db38-48f3-8328-6bdeff2f20a9'::uuid, 215, 200, 180, 100),
  ('03e6c652-be4f-4b1d-80a5-483dfba37910'::uuid, 320, 310, 285, 180),
  ('09cbeddc-86c5-4599-a255-19b2c253bd40'::uuid, 255, 240, 220, 130),
  ('d362b3a4-a044-4a45-a408-e04d45ccbf1e'::uuid, 280, 270, 245, 150),
  ('87dc7a4d-1e1e-4c4a-9c8b-f918eff31f6e'::uuid, 345, 335, 315, 200),
  ('b5e01373-9abb-49d7-8523-586c381849c9'::uuid, 295, 280, 260, 160),
  ('b6069981-ae14-4315-8ce0-dd11a57fc3aa'::uuid, 295, 280, 260, 160),
  ('0cde0909-329f-4895-9bf3-ae9c52c612ab'::uuid, 345, 335, 315, 200),
  ('65872265-e237-4c66-9da7-ff4c24a27894'::uuid, 215, 200, 180, 100),
  ('121d4e3e-e5eb-49cc-a1bf-30d01928d3bd'::uuid, 215, 200, 180, 100),
  ('b6417bbe-501b-4aca-abf3-f5a4cd517205'::uuid, 215, 200, 180, 100);

-- Perakende ürün varlığı (isimle DEĞİL id ile)
DO $$
DECLARE missing int;
BEGIN
  SELECT COUNT(*) INTO missing
  FROM _v2_tier_seed s
  LEFT JOIN public.products p ON p.id = s.source_product_id
  WHERE p.id IS NULL OR p.sales_channel IS DISTINCT FROM 'retail';
  IF missing > 0 THEN
    RAISE EXCEPTION 'preflight_failed: % seed uuid retail products tablosunda yok', missing;
  END IF;
END $$;

-- Katalog satırı varlığı
DO $$
DECLARE missing int;
BEGIN
  SELECT COUNT(*) INTO missing
  FROM _v2_tier_seed s
  LEFT JOIN public.custom_box_products cbp ON cbp.source_product_id = s.source_product_id
  WHERE cbp.id IS NULL;
  IF missing > 0 THEN
    RAISE EXCEPTION 'preflight_failed: % ürün custom_box_products kataloğunda yok — önce admin ile ekleyin', missing;
  END IF;
END $$;

-- Mevcut değerler (özet)
SELECT 'before' AS phase,
       COUNT(*) AS matched_rows,
       MIN(cbp.price_6) AS min_price_6,
       MAX(cbp.price_6) AS max_price_6
FROM public.custom_box_products cbp
JOIN _v2_tier_seed s ON s.source_product_id = cbp.source_product_id;

UPDATE public.custom_box_products cbp
SET
  price_3 = s.price_3,
  price_6 = s.price_6,
  price_12 = s.price_12,
  target_net_amount = s.target_net_amount,
  updated_at = now()
FROM _v2_tier_seed s
WHERE cbp.source_product_id = s.source_product_id;

DO $$
DECLARE matched int;
BEGIN
  SELECT COUNT(*) INTO matched
  FROM public.custom_box_products cbp
  JOIN _v2_tier_seed s ON s.source_product_id = cbp.source_product_id
  WHERE cbp.price_3 = s.price_3
    AND cbp.price_6 = s.price_6
    AND cbp.price_12 = s.price_12
    AND cbp.target_net_amount = s.target_net_amount;
  IF matched <> 36 THEN
    RAISE EXCEPTION 'verify_failed: expected 36 tier rows, got %', matched;
  END IF;
END $$;

-- Sonuç tablosu
SELECT
  p.slug,
  p.name,
  s.source_product_id,
  cbp.price_3,
  cbp.price_6,
  cbp.price_12,
  cbp.target_net_amount,
  cbp.unit_jar_price AS legacy_unit_jar_price_unchanged
FROM _v2_tier_seed s
JOIN public.products p ON p.id = s.source_product_id
JOIN public.custom_box_products cbp ON cbp.source_product_id = s.source_product_id
ORDER BY p.name;

COMMIT;
