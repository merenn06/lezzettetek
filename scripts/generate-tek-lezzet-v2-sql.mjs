/**
 * Tek Lezzet V2 SQL üretici (repo dosyaları; canlıya yazmaz).
 * node scripts/generate-tek-lezzet-v2-sql.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SQL_DIR = path.join(__dirname, '../supabase/sql');

const CATALOG_36 = [
  { label: 'Büyük enginar', slug: 'urun-ithal-enginar', id: '2e165069-1caf-49b2-aef2-a3bc2aa5d2e7', sort: 10 },
  { label: 'Küçük enginar', slug: 'urun-kucuk-enginar-ithal', id: 'd1870dec-23c6-49bf-bd12-d81e7f5aefcb', sort: 20 },
  { label: "5'li enginar", slug: 'urun-besli-enginar', id: '1701604c-5e02-4d30-86c3-a9a8f23f4cd1', sort: 30 },
  { label: "4'lü sofralık enginar", slug: 'urun-tek-enginar', id: 'f94a9b17-f6d7-4fcd-b20a-4ebb0a69317e', sort: 40 },
  { label: 'Büyük sapsız enginar kalbi', slug: 'byk-sapsz-enginar-kalbi', id: 'ea1a19ad-f1c6-48a1-9e87-997e6970eec3', sort: 50 },
  { label: 'Büyük saplı enginar kalbi', slug: 'urun-buyuk-sapli-kalp', id: 'd81b60e4-770c-4db9-8904-859534233340', sort: 60 },
  { label: 'Sapsız enginar kalbi', slug: 'urun-sapsiz-kalp', id: '36dc64a4-581e-478a-8379-789921516515', sort: 70 },
  { label: 'Doğranmış enginar', slug: 'dogranmis_enginar', id: 'bcbef6a8-6bb8-46a3-8048-3b37f1ffffd3', sort: 80 },
  { label: 'Küçük baklalı enginar', slug: 'urun-tekli-kucuk-baklali-enginar', id: '106dcb15-bf8e-433f-8abc-356348580231', sort: 90 },
  { label: 'Büyük baklalı enginar', slug: 'urun-tekli-buyuk-baklali-enginar', id: '6bed357b-3db5-46d5-9b7c-d5c7aaf7944f', sort: 100 },
  { label: 'Enginar salatası', slug: 'tekli-enginar-salatasi', id: '0b30e100-e487-4352-9aba-7b2d395e60b1', sort: 110 },
  { label: 'Enginar kalbi salatası', slug: 'urun-tekli-enginar-kalbi-salatasi', id: '75756e49-1644-4aa2-a9c7-cbbb9a5cc8c5', sort: 120 },
  { label: 'Kapyalı marine enginar', slug: 'urun-tekli-marine-enginar', id: '6d0ae88b-7ad2-43db-b740-13d5ca22a00c', sort: 130 },
  { label: 'Körili marine enginar', slug: 'urun-tekli-korili-marine-enginar', id: '5c7dfe5c-957d-4503-a9fe-d5b2daa0a465', sort: 140 },
  { label: 'İsli enginar kalbi', slug: 'urun-tekli-isli-enginar-kalbi', id: '3820f2a4-3877-4345-a29b-fc2c3a03831c', sort: 150 },
  {
    label: 'Damıtılmış enginar suyu 1 L',
    slug: 'urun-enginar-damitma-suyu-1lt',
    id: 'f96e0573-3ebe-44fb-aebd-97647cd5ca3c',
    sort: 160,
    physicalBoxBlocked: true,
  },
  { label: 'Sultani bamya', slug: 'urun-tombul-bamya', id: 'cd122fbb-3f97-4406-889f-971267b4d5f0', sort: 170 },
  { label: 'Kereviz', slug: 'urun-kereviz', id: '0c5f4580-0d36-4157-ba3e-36d8f4005058', sort: 180 },
  { label: 'Domates sosu', slug: 'urun-domates-sos', id: 'aa1de384-fa8d-4ef7-a261-700efbf9e7b3', sort: 190 },
  { label: 'Domates ve biber sosu', slug: 'urun-domates-biber-sos', id: 'f599705f-7b36-4c35-bd00-33ff520bb6a5', sort: 200 },
  { label: 'Domates salçası', slug: 'urun-kapya-biberli-domates-salcasi', id: 'bdff42a1-6b57-400d-a94b-5c517fd53f30', sort: 210 },
  { label: 'Garnitür', slug: 'urun-garnitur', id: 'b0929606-f857-4342-83ed-a8510342bbe1', sort: 220 },
  { label: 'Bezelye', slug: 'urun-bezelye', id: '4c575803-b69a-47fd-8b39-cca66afc4469', sort: 230 },
  { label: 'Mısır', slug: 'urun-tekli-misir', id: '80838c61-bf6c-4d4c-9152-c1cbd709e55c', sort: 240 },
  { label: 'İç bakla', slug: 'urun-teklibakla', id: '83a162ef-608b-40e7-8e7c-bf1eef5c1d2d', sort: 250 },
  { label: 'Marine sarımsak', slug: 'urun-sarimsak', id: 'd150a574-db38-48f3-8328-6bdeff2f20a9', sort: 260 },
  { label: 'Börülce', slug: 'urun-borulce', id: '03e6c652-be4f-4b1d-80a5-483dfba37910', sort: 270 },
  { label: 'Şevketibostan', slug: 'urun-sevketibostan', id: '09cbeddc-86c5-4599-a255-19b2c253bd40', sort: 280 },
  { label: 'Bamya turşusu', slug: 'urun-tekli-bamya-tursusu', id: 'd362b3a4-a044-4a45-a408-e04d45ccbf1e', sort: 290 },
  { label: 'Erik turşusu', slug: 'urun-tekli-erik-tursusu', id: '87dc7a4d-1e1e-4c4a-9c8b-f918eff31f6e', sort: 300 },
  { label: 'Pancar turşusu', slug: 'urun-tekli-pancar-tursusu', id: 'b5e01373-9abb-49d7-8523-586c381849c9', sort: 310 },
  { label: 'Karışık turşu', slug: 'urun-tekli-karisik-tursu', id: 'b6069981-ae14-4315-8ce0-dd11a57fc3aa', sort: 320 },
  { label: 'Ceyhan acı biber turşusu', slug: 'urun-tekli-ceyhan-aci-biber-tursusu', id: '0cde0909-329f-4895-9bf3-ae9c52c612ab', sort: 330 },
  { label: 'Jalapeno turşusu', slug: 'urun-tekli-jalapeno-tursusu', id: '65872265-e237-4c66-9da7-ff4c24a27894', sort: 340 },
  { label: 'Kornişon turşusu', slug: 'urun-tekli-kornison-tursusu', id: '121d4e3e-e5eb-49cc-a1bf-30d01928d3bd', sort: 350 },
  { label: 'Sarımsak turşusu', slug: 'urun-tekli-sarimsak-tursusu', id: 'b6417bbe-501b-4aca-abf3-f5a4cd517205', sort: 360 },
];

const MULTI_PACK_35 = [
  { id: '1076d9b1-bc79-45c5-8550-359dbaa32dee', slug: '4_adet_bamya', price: 1095 },
  { id: '3e050369-3826-46ae-bfdf-69c224c3f5ca', slug: '4_adet_bezelye', price: 695 },
  { id: '3b5053aa-8776-4e3f-a734-3200bdaa1b15', slug: '4_adet_buyuk_sapsiz_kalp', price: 1345 },
  { id: '87b30c88-bbb7-42f3-bef8-c1184f17b047', slug: '4-adet-5li-enginar', price: 1045 },
  { id: '449daf3f-391b-4aa8-bce5-59eea685b634', slug: '4-adet-buyuk-enginar', price: 1595 },
  { id: 'd8386b24-2864-4dc7-8c78-01d46bbd404f', slug: '4-adet-dogranmis-domates-ve-biber', price: 845 },
  { id: 'c243d742-40a4-42c2-8a7b-252b2c83f82d', slug: '4-adet-dogranmis-enginar', price: 845 },
  { id: '340ef5cc-968e-49c0-9bd4-bbaa6a736cb2', slug: '4-adet-domates-sos', price: 795 },
  { id: 'f046949f-0132-44a2-98f4-e8d256091e3d', slug: '4-adet-garnitur', price: 695 },
  { id: '66c1f8ba-4527-48e2-a35d-d630247752e0', slug: '4-adet-kereviz', price: 1095 },
  { id: '4824cda7-c080-4a50-a6d5-319e4065e0f2', slug: '4-adet-kol-kucuk-enginar', price: 1195 },
  { id: '3d710d0f-9d15-4c99-88f9-b1caf7ad3ba5', slug: '4-adet-sapli-buyuk-kalp', price: 1345 },
  { id: '89e14c99-92d4-4c4c-b013-be1cef229584', slug: '4-adet-sarimsak', price: 895 },
  { id: '1eb8f922-7a97-47a1-b527-1a324796044a', slug: '4-borulce', price: 1045 },
  { id: '73e92f6d-c556-4823-b81c-02428afe6cf1', slug: '4-sevketibostan', price: 1045 },
  { id: '7091ae22-5daa-4f04-bea1-692490d2a959', slug: '4adet_sapsiz_kucuk_kalp', price: 1245 },
  { id: '0d1d615f-203f-4fb3-a8d3-3c74d6fc48d9', slug: '4lu-enginar-4-adet', price: 1095 },
  { id: '62ab797e-be10-4a13-9db0-2b966df0ea10', slug: 'isli-enginar-kalbi', price: 2195 },
  { id: '9c4ddf0e-673f-4e32-aa71-17d01b7db77c', slug: 'kapyali-marine-enginar', price: 1895 },
  { id: '42ba2c8a-91f5-4293-853f-95c3b52f7d19', slug: 'korili-marine-enginar', price: 1895 },
  { id: '71dd2f02-b3b3-4dc8-89b1-141a8bcd4de2', slug: 'soslu-enginar', price: 1295 },
  { id: '951e0ec7-95dd-43f1-9235-ccea76c8ebdf', slug: 'soslu-enginarkalbi', price: 1095 },
  { id: '29d2da03-3f5d-4c34-9ea4-de80c079f1b2', slug: 'urun-3-adet-baklali-enginar', price: 1495 },
  { id: 'e0194a7a-91b2-4691-922c-80fcdba841d3', slug: 'urun-3-adet-bamya-tursusu', price: 1095 },
  { id: '220549ad-e7a8-4bcd-a5b7-89a6ef67cc64', slug: 'urun-3-adet-erik-tursusu', price: 1195 },
  { id: '9f53b515-297c-4563-b7ef-9801a393757c', slug: 'urun-3-adet-karisik-tursu', price: 945 },
  { id: '2c69ed35-d265-47dd-bddc-2ccc5400eef4', slug: 'urun-3-adet-kornison-tursusu', price: 695 },
  { id: '0fcda600-ebb5-4766-832a-a621722e4da8', slug: 'urun-3-adet-pancar-tursusu', price: 945 },
  { id: '01e8d028-867e-4254-a9c8-b2f5f50ff583', slug: 'urun-4-adet-aci-biber-tursusu', price: 1495 },
  { id: '3caaefc9-665b-472c-960f-3eed86a5651d', slug: 'urun-4-adet-domates-salcasi', price: 795 },
  { id: 'eb062ca5-2821-40fc-8a78-ee3286c9a35f', slug: 'urun-4-adet-jalapeno-biber-tursusu', price: 845 },
  { id: '9bcb0487-bfdc-4552-8339-71729bfce6c7', slug: 'urun-4-adet-kucuk-baklali-enginar', price: 1495 },
  { id: '7a2d0127-0485-46dc-adf2-c873d7bb095e', slug: 'urun-4-adet-misir', price: 895 },
  { id: '85200c68-d7f0-429f-9c53-e540a3e50d2e', slug: 'urun-4-adet-sarimsak-tursusu', price: 1095 },
  { id: '70f1ac8f-762a-4af7-8ed1-0ebaad0152d0', slug: 'urun-bakla', price: 1395 },
];

const catalogSeedSql = `-- =============================================================================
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
${CATALOG_36.map(
  (r) =>
    `  ('${r.id}'::uuid, '${r.slug}', ${r.sort}, ${r.physicalBoxBlocked ? 'true' : 'false'})`
).join(',\n')};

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
`;

fs.writeFileSync(path.join(SQL_DIR, 'tek_lezzet_v2_custom_box_catalog_seed.sql'), catalogSeedSql);

const multiPackSql = `-- =============================================================================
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
${MULTI_PACK_35.map(
  (r) =>
    `  ('${r.id}'::uuid, '${r.slug}', ${r.price}, ${r.price - 100})`
).join(',\n')};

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
`;

fs.writeFileSync(
  path.join(SQL_DIR, 'tek_lezzet_v2_multipack_prices_minus_100_post_go_live.sql'),
  multiPackSql
);

console.log('Wrote catalog seed + multipack SQL to', SQL_DIR);