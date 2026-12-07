-- =============================================================================
-- Tek Lezzet V2 — 35 hazır çoklu paket: products.price − 100 TL
-- MANUEL: Canlı vitrin güncellemesi (tekli 36 + kutu ayrı dosyalarda).
-- Dahil DEĞİL: 995 TL kampanya (sales_channel=campaign_995), taze enginar tekli.
-- products.stock DEĞİŞMEZ.
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '120s';

BEGIN;

CREATE TEMP TABLE _v2_multipack_seed (
  product_id uuid PRIMARY KEY,
  slug text NOT NULL,
  price_before numeric(12,2) NOT NULL,
  price_after numeric(12,2) NOT NULL
) ON COMMIT DROP;

INSERT INTO _v2_multipack_seed (product_id, slug, price_before, price_after)
VALUES
  ('1076d9b1-bc79-45c5-8550-359dbaa32dee'::uuid, '4_adet_bamya', 1095, 995),
  ('3e050369-3826-46ae-bfdf-69c224c3f5ca'::uuid, '4_adet_bezelye', 695, 595),
  ('3b5053aa-8776-4e3f-a734-3200bdaa1b15'::uuid, '4_adet_buyuk_sapsiz_kalp', 1345, 1245),
  ('87b30c88-bbb7-42f3-bef8-c1184f17b047'::uuid, '4-adet-5li-enginar', 1045, 945),
  ('449daf3f-391b-4aa8-bce5-59eea685b634'::uuid, '4-adet-buyuk-enginar', 1595, 1495),
  ('d8386b24-2864-4dc7-8c78-01d46bbd404f'::uuid, '4-adet-dogranmis-domates-ve-biber', 845, 745),
  ('c243d742-40a4-42c2-8a7b-252b2c83f82d'::uuid, '4-adet-dogranmis-enginar', 845, 745),
  ('340ef5cc-968e-49c0-9bd4-bbaa6a736cb2'::uuid, '4-adet-domates-sos', 795, 695),
  ('f046949f-0132-44a2-98f4-e8d256091e3d'::uuid, '4-adet-garnitur', 695, 595),
  ('66c1f8ba-4527-48e2-a35d-d630247752e0'::uuid, '4-adet-kereviz', 1095, 995),
  ('4824cda7-c080-4a50-a6d5-319e4065e0f2'::uuid, '4-adet-kol-kucuk-enginar', 1195, 1095),
  ('3d710d0f-9d15-4c99-88f9-b1caf7ad3ba5'::uuid, '4-adet-sapli-buyuk-kalp', 1345, 1245),
  ('89e14c99-92d4-4c4c-b013-be1cef229584'::uuid, '4-adet-sarimsak', 895, 795),
  ('1eb8f922-7a97-47a1-b527-1a324796044a'::uuid, '4-borulce', 1045, 945),
  ('73e92f6d-c556-4823-b81c-02428afe6cf1'::uuid, '4-sevketibostan', 1045, 945),
  ('7091ae22-5daa-4f04-bea1-692490d2a959'::uuid, '4adet_sapsiz_kucuk_kalp', 1245, 1145),
  ('0d1d615f-203f-4fb3-a8d3-3c74d6fc48d9'::uuid, '4lu-enginar-4-adet', 1095, 995),
  ('62ab797e-be10-4a13-9db0-2b966df0ea10'::uuid, 'isli-enginar-kalbi', 2195, 2095),
  ('9c4ddf0e-673f-4e32-aa71-17d01b7db77c'::uuid, 'kapyali-marine-enginar', 1895, 1795),
  ('42ba2c8a-91f5-4293-853f-95c3b52f7d19'::uuid, 'korili-marine-enginar', 1895, 1795),
  ('71dd2f02-b3b3-4dc8-89b1-141a8bcd4de2'::uuid, 'soslu-enginar', 1295, 1195),
  ('951e0ec7-95dd-43f1-9235-ccea76c8ebdf'::uuid, 'soslu-enginarkalbi', 1095, 995),
  ('29d2da03-3f5d-4c34-9ea4-de80c079f1b2'::uuid, 'urun-3-adet-baklali-enginar', 1495, 1395),
  ('e0194a7a-91b2-4691-922c-80fcdba841d3'::uuid, 'urun-3-adet-bamya-tursusu', 1095, 995),
  ('220549ad-e7a8-4bcd-a5b7-89a6ef67cc64'::uuid, 'urun-3-adet-erik-tursusu', 1195, 1095),
  ('9f53b515-297c-4563-b7ef-9801a393757c'::uuid, 'urun-3-adet-karisik-tursu', 945, 845),
  ('2c69ed35-d265-47dd-bddc-2ccc5400eef4'::uuid, 'urun-3-adet-kornison-tursusu', 695, 595),
  ('0fcda600-ebb5-4766-832a-a621722e4da8'::uuid, 'urun-3-adet-pancar-tursusu', 945, 845),
  ('01e8d028-867e-4254-a9c8-b2f5f50ff583'::uuid, 'urun-4-adet-aci-biber-tursusu', 1495, 1395),
  ('3caaefc9-665b-472c-960f-3eed86a5651d'::uuid, 'urun-4-adet-domates-salcasi', 795, 695),
  ('eb062ca5-2821-40fc-8a78-ee3286c9a35f'::uuid, 'urun-4-adet-jalapeno-biber-tursusu', 845, 745),
  ('9bcb0487-bfdc-4552-8339-71729bfce6c7'::uuid, 'urun-4-adet-kucuk-baklali-enginar', 1495, 1395),
  ('7a2d0127-0485-46dc-adf2-c873d7bb095e'::uuid, 'urun-4-adet-misir', 895, 795),
  ('85200c68-d7f0-429f-9c53-e540a3e50d2e'::uuid, 'urun-4-adet-sarimsak-tursusu', 1095, 995),
  ('70f1ac8f-762a-4af7-8ed1-0ebaad0152d0'::uuid, 'urun-bakla', 1395, 1295);

DO $$
DECLARE bad int;
BEGIN
  SELECT COUNT(*) INTO bad
  FROM _v2_multipack_seed s
  LEFT JOIN public.products p ON p.id = s.product_id
  WHERE p.id IS NULL
     OR p.sales_channel IS DISTINCT FROM 'retail'
     OR p.slug IS DISTINCT FROM s.slug
     OR p.price IS DISTINCT FROM s.price_before;
  IF bad > 0 THEN
    RAISE EXCEPTION 'preflight_failed: % paket uuid/slug/fiyat öncesi uyuşmuyor (SQL yeniden üretin)', bad;
  END IF;
  SELECT COUNT(*) INTO bad FROM _v2_multipack_seed WHERE price_after < 0;
  IF bad > 0 THEN
    RAISE EXCEPTION 'preflight_failed: negatif fiyat riski';
  END IF;
END $$;

SELECT slug, product_id, price_before, price_after FROM _v2_multipack_seed ORDER BY slug;

UPDATE public.products p
SET price = s.price_after
FROM _v2_multipack_seed s
WHERE p.id = s.product_id;

DO $$
DECLARE matched int;
BEGIN
  SELECT COUNT(*) INTO matched
  FROM public.products p
  JOIN _v2_multipack_seed s ON s.product_id = p.id
  WHERE p.price = s.price_after;
  IF matched <> 35 THEN
    RAISE EXCEPTION 'verify_failed: expected 35 multipack prices, got %', matched;
  END IF;
END $$;

SELECT p.slug, p.price AS price_after FROM _v2_multipack_seed s
JOIN public.products p ON p.id = s.product_id ORDER BY p.slug;

COMMIT;

-- Geri alma (manuel): UPDATE products p SET price = s.price_before FROM _v2_multipack_seed s WHERE p.id = s.product_id;
