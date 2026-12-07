-- =============================================================================
-- Tek Lezzet V2 — 36 tekli retail GERİ ALMA (price + compare_at_price + unit_price_text)
-- Üretim: scripts/generate-v2-price-rollback-sql.mjs (2026-12-07T13:50:18.344Z)
-- Go-live sonrası tekli fiyat SQL çalıştırıldıysa bu dosyayı onayla çalıştırın.
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '120s';

BEGIN;

CREATE TEMP TABLE _v2_retail_rollback (
  product_id uuid PRIMARY KEY,
  slug text NOT NULL,
  restore_price numeric(12,2) NOT NULL,
  restore_compare_at_price numeric(12,2),
  restore_unit_price_text text
) ON COMMIT DROP;

INSERT INTO _v2_retail_rollback (product_id, slug, restore_price, restore_compare_at_price, restore_unit_price_text)
VALUES
  ('2e165069-1caf-49b2-aef2-a3bc2aa5d2e7'::uuid, 'urun-ithal-enginar', 545, NULL, NULL),
  ('d1870dec-23c6-49bf-bd12-d81e7f5aefcb'::uuid, 'urun-kucuk-enginar-ithal', 445, NULL, NULL),
  ('1701604c-5e02-4d30-86c3-a9a8f23f4cd1'::uuid, 'urun-besli-enginar', 445, NULL, NULL),
  ('f94a9b17-f6d7-4fcd-b20a-4ebb0a69317e'::uuid, 'urun-tek-enginar', 295, NULL, NULL),
  ('ea1a19ad-f1c6-48a1-9e87-997e6970eec3'::uuid, 'byk-sapsz-enginar-kalbi', 545, 399.95, NULL),
  ('d81b60e4-770c-4db9-8904-859534233340'::uuid, 'urun-buyuk-sapli-kalp', 495, 399.95, NULL),
  ('36dc64a4-581e-478a-8379-789921516515'::uuid, 'urun-sapsiz-kalp', 445, 349.95, NULL),
  ('bcbef6a8-6bb8-46a3-8048-3b37f1ffffd3'::uuid, 'dogranmis_enginar', 345, 249.95, NULL),
  ('106dcb15-bf8e-433f-8abc-356348580231'::uuid, 'urun-tekli-kucuk-baklali-enginar', 445, NULL, NULL),
  ('6bed357b-3db5-46d5-9b7c-d5c7aaf7944f'::uuid, 'urun-tekli-buyuk-baklali-enginar', 545, NULL, NULL),
  ('0b30e100-e487-4352-9aba-7b2d395e60b1'::uuid, 'tekli-enginar-salatasi', 400, NULL, NULL),
  ('75756e49-1644-4aa2-a9c7-cbbb9a5cc8c5'::uuid, 'urun-tekli-enginar-kalbi-salatasi', 400, NULL, NULL),
  ('6d0ae88b-7ad2-43db-b740-13d5ca22a00c'::uuid, 'urun-tekli-marine-enginar', 495, NULL, NULL),
  ('5c7dfe5c-957d-4503-a9fe-d5b2daa0a465'::uuid, 'urun-tekli-korili-marine-enginar', 495, NULL, NULL),
  ('3820f2a4-3877-4345-a29b-fc2c3a03831c'::uuid, 'urun-tekli-isli-enginar-kalbi', 495, NULL, NULL),
  ('f96e0573-3ebe-44fb-aebd-97647cd5ca3c'::uuid, 'urun-enginar-damitma-suyu-1lt', 295, NULL, NULL),
  ('cd122fbb-3f97-4406-889f-971267b4d5f0'::uuid, 'urun-tombul-bamya', 345, NULL, NULL),
  ('0c5f4580-0d36-4157-ba3e-36d8f4005058'::uuid, 'urun-kereviz', 495, NULL, NULL),
  ('aa1de384-fa8d-4ef7-a261-700efbf9e7b3'::uuid, 'urun-domates-sos', 295, NULL, NULL),
  ('f599705f-7b36-4c35-bd00-33ff520bb6a5'::uuid, 'urun-domates-biber-sos', 295, NULL, NULL),
  ('bdff42a1-6b57-400d-a94b-5c517fd53f30'::uuid, 'urun-kapya-biberli-domates-salcasi', 245, NULL, NULL),
  ('b0929606-f857-4342-83ed-a8510342bbe1'::uuid, 'urun-garnitur', 245, NULL, NULL),
  ('4c575803-b69a-47fd-8b39-cca66afc4469'::uuid, 'urun-bezelye', 245, NULL, NULL),
  ('80838c61-bf6c-4d4c-9152-c1cbd709e55c'::uuid, 'urun-tekli-misir', 245, NULL, NULL),
  ('83a162ef-608b-40e7-8e7c-bf1eef5c1d2d'::uuid, 'urun-teklibakla', 500, NULL, NULL),
  ('d150a574-db38-48f3-8328-6bdeff2f20a9'::uuid, 'urun-sarimsak', 295, NULL, NULL),
  ('03e6c652-be4f-4b1d-80a5-483dfba37910'::uuid, 'urun-borulce', 395, NULL, NULL),
  ('09cbeddc-86c5-4599-a255-19b2c253bd40'::uuid, 'urun-sevketibostan', 395, NULL, NULL),
  ('d362b3a4-a044-4a45-a408-e04d45ccbf1e'::uuid, 'urun-tekli-bamya-tursusu', 345, NULL, NULL),
  ('87dc7a4d-1e1e-4c4a-9c8b-f918eff31f6e'::uuid, 'urun-tekli-erik-tursusu', 395, NULL, NULL),
  ('b5e01373-9abb-49d7-8523-586c381849c9'::uuid, 'urun-tekli-pancar-tursusu', 395, NULL, NULL),
  ('b6069981-ae14-4315-8ce0-dd11a57fc3aa'::uuid, 'urun-tekli-karisik-tursu', 395, NULL, NULL),
  ('0cde0909-329f-4895-9bf3-ae9c52c612ab'::uuid, 'urun-tekli-ceyhan-aci-biber-tursusu', 395, NULL, NULL),
  ('65872265-e237-4c66-9da7-ff4c24a27894'::uuid, 'urun-tekli-jalapeno-tursusu', 295, NULL, NULL),
  ('121d4e3e-e5eb-49cc-a1bf-30d01928d3bd'::uuid, 'urun-tekli-kornison-tursusu', 245, NULL, NULL),
  ('b6417bbe-501b-4aca-abf3-f5a4cd517205'::uuid, 'urun-tekli-sarimsak-tursusu', 245, NULL, NULL);

UPDATE public.products p
SET
  price = r.restore_price,
  compare_at_price = r.restore_compare_at_price,
  unit_price_text = r.restore_unit_price_text
FROM _v2_retail_rollback r
WHERE p.id = r.product_id;

DO $$
DECLARE matched int;
BEGIN
  SELECT COUNT(*) INTO matched
  FROM public.products p
  JOIN _v2_retail_rollback r ON r.product_id = p.id
  WHERE p.price = r.restore_price;
  IF matched <> 36 THEN
    RAISE EXCEPTION 'rollback_verify_failed: expected 36 prices restored, got %', matched;
  END IF;
END $$;

COMMIT;
