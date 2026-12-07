-- =============================================================================
-- Tek Lezzet V2 — products.price güncellemesi (36 tekli SKU)
-- MANUEL: Site canlıya alındıktan SONRA çalıştırın.
-- price_before: snapshots/tek_lezzet_v2_retail_36_pre_go_live.json (2026-12-07)
-- custom_box_products BU DOSYADA DEĞİŞMEZ. Stok alanlarına dokunulmaz.
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '120s';

BEGIN;

CREATE TEMP TABLE _v2_retail_seed (
  product_id uuid PRIMARY KEY,
  price_before numeric(12,2) NOT NULL,
  new_price numeric(12,2) NOT NULL
) ON COMMIT DROP;

INSERT INTO _v2_retail_seed (product_id, price_before, new_price)
VALUES
  ('2e165069-1caf-49b2-aef2-a3bc2aa5d2e7'::uuid, 545, 605),
  ('d1870dec-23c6-49bf-bd12-d81e7f5aefcb'::uuid, 445, 515),
  ('1701604c-5e02-4d30-86c3-a9a8f23f4cd1'::uuid, 445, 455),
  ('f94a9b17-f6d7-4fcd-b20a-4ebb0a69317e'::uuid, 295, 405),
  ('ea1a19ad-f1c6-48a1-9e87-997e6970eec3'::uuid, 545, 645),
  ('d81b60e4-770c-4db9-8904-859534233340'::uuid, 495, 645),
  ('36dc64a4-581e-478a-8379-789921516515'::uuid, 445, 535),
  ('bcbef6a8-6bb8-46a3-8048-3b37f1ffffd3'::uuid, 345, 415),
  ('106dcb15-bf8e-433f-8abc-356348580231'::uuid, 445, 535),
  ('6bed357b-3db5-46d5-9b7c-d5c7aaf7944f'::uuid, 545, 545),
  ('0b30e100-e487-4352-9aba-7b2d395e60b1'::uuid, 400, 435),
  ('75756e49-1644-4aa2-a9c7-cbbb9a5cc8c5'::uuid, 400, 435),
  ('6d0ae88b-7ad2-43db-b740-13d5ca22a00c'::uuid, 495, 495),
  ('5c7dfe5c-957d-4503-a9fe-d5b2daa0a465'::uuid, 495, 495),
  ('3820f2a4-3877-4345-a29b-fc2c3a03831c'::uuid, 495, 495),
  ('f96e0573-3ebe-44fb-aebd-97647cd5ca3c'::uuid, 295, 375),
  ('cd122fbb-3f97-4406-889f-971267b4d5f0'::uuid, 345, 375),
  ('0c5f4580-0d36-4157-ba3e-36d8f4005058'::uuid, 495, 495),
  ('aa1de384-fa8d-4ef7-a261-700efbf9e7b3'::uuid, 295, 355),
  ('f599705f-7b36-4c35-bd00-33ff520bb6a5'::uuid, 295, 375),
  ('bdff42a1-6b57-400d-a94b-5c517fd53f30'::uuid, 245, 325),
  ('b0929606-f857-4342-83ed-a8510342bbe1'::uuid, 245, 325),
  ('4c575803-b69a-47fd-8b39-cca66afc4469'::uuid, 245, 325),
  ('80838c61-bf6c-4d4c-9152-c1cbd709e55c'::uuid, 245, 315),
  ('83a162ef-608b-40e7-8e7c-bf1eef5c1d2d'::uuid, 500, 500),
  ('d150a574-db38-48f3-8328-6bdeff2f20a9'::uuid, 295, 315),
  ('03e6c652-be4f-4b1d-80a5-483dfba37910'::uuid, 395, 415),
  ('09cbeddc-86c5-4599-a255-19b2c253bd40'::uuid, 395, 395),
  ('d362b3a4-a044-4a45-a408-e04d45ccbf1e'::uuid, 345, 375),
  ('87dc7a4d-1e1e-4c4a-9c8b-f918eff31f6e'::uuid, 395, 445),
  ('b5e01373-9abb-49d7-8523-586c381849c9'::uuid, 395, 395),
  ('b6069981-ae14-4315-8ce0-dd11a57fc3aa'::uuid, 395, 395),
  ('0cde0909-329f-4895-9bf3-ae9c52c612ab'::uuid, 395, 445),
  ('65872265-e237-4c66-9da7-ff4c24a27894'::uuid, 295, 315),
  ('121d4e3e-e5eb-49cc-a1bf-30d01928d3bd'::uuid, 245, 315),
  ('b6417bbe-501b-4aca-abf3-f5a4cd517205'::uuid, 245, 315);

DO $$
DECLARE missing int;
BEGIN
  SELECT COUNT(*) INTO missing
  FROM _v2_retail_seed s
  LEFT JOIN public.products p ON p.id = s.product_id
  WHERE p.id IS NULL OR p.sales_channel IS DISTINCT FROM 'retail' OR p.is_active IS NOT TRUE;
  IF missing > 0 THEN
    RAISE EXCEPTION 'preflight_failed: % uuid aktif retail ürün değil', missing;
  END IF;
END $$;

DO $$
DECLARE bad int;
BEGIN
  SELECT COUNT(*) INTO bad
  FROM _v2_retail_seed s
  JOIN public.products p ON p.id = s.product_id
  WHERE p.price IS DISTINCT FROM s.price_before;
  IF bad > 0 THEN
    RAISE EXCEPTION 'preflight_failed: % tekli ürün mevcut fiyat price_before ile uyuşmuyor (snapshot yenileyin)', bad;
  END IF;
END $$;

SELECT
  p.slug,
  p.id,
  s.price_before,
  s.new_price AS price_after
FROM _v2_retail_seed s
JOIN public.products p ON p.id = s.product_id
ORDER BY p.name;

UPDATE public.products p
SET price = s.new_price
FROM _v2_retail_seed s
WHERE p.id = s.product_id;

DO $$
DECLARE matched int;
BEGIN
  SELECT COUNT(*) INTO matched
  FROM public.products p
  JOIN _v2_retail_seed s ON s.product_id = p.id
  WHERE p.price = s.new_price;
  IF matched <> 36 THEN
    RAISE EXCEPTION 'verify_failed: expected 36 retail prices, got %', matched;
  END IF;
END $$;

SELECT p.slug, p.id, p.price AS price_after_update
FROM _v2_retail_seed s
JOIN public.products p ON p.id = s.product_id
ORDER BY p.name;

COMMIT;
