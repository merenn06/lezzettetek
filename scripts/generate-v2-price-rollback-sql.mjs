/**
 * Salt okunur DB → rollback SQL + retail preflight snapshot (DB'ye yazmaz).
 * node scripts/generate-v2-price-rollback-sql.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SQL_DIR = path.join(__dirname, '../supabase/sql');
const SNAPSHOT_DIR = path.join(SQL_DIR, 'snapshots');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvFile(path.join(__dirname, '../.env.local'));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

if (!url || !key) {
  console.error('SKIP: Supabase env eksik (.env.local)');
  process.exit(2);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

function parseRetailGoLive(sql) {
  const rows = [];
  const re = /\('([0-9a-f-]{36})'::uuid,\s*(\d+(?:\.\d+)?)\)/gi;
  let m;
  while ((m = re.exec(sql)) !== null) {
    rows.push({ id: m[1], newPrice: Number(m[2]) });
  }
  return rows;
}

function parseMultipackGoLive(sql) {
  const rows = [];
  const re =
    /\('([0-9a-f-]{36})'::uuid,\s*'([^']+)',\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\)/gi;
  let m;
  while ((m = re.exec(sql)) !== null) {
    rows.push({
      id: m[1],
      slug: m[2],
      priceBefore: Number(m[3]),
      priceAfter: Number(m[4]),
    });
  }
  return rows;
}

function sqlStr(v) {
  if (v == null || v === '') return 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}

function sqlNullableNumeric(v) {
  if (v == null || v === '' || !Number.isFinite(Number(v))) return 'NULL';
  return String(Number(v));
}

const retailGoLivePath = path.join(
  SQL_DIR,
  'tek_lezzet_v2_retail_product_prices_post_go_live.sql'
);
const multipackGoLivePath = path.join(
  SQL_DIR,
  'tek_lezzet_v2_multipack_prices_minus_100_post_go_live.sql'
);

const retailSeed = parseRetailGoLive(fs.readFileSync(retailGoLivePath, 'utf8'));
const multipackSeed = parseMultipackGoLive(
  fs.readFileSync(multipackGoLivePath, 'utf8')
);

const retailIds = retailSeed.map((r) => r.id);
const allIds = [...new Set([...retailIds, ...multipackSeed.map((r) => r.id)])];

const { data: products, error } = await sb
  .from('products')
  .select('id, slug, price, compare_at_price, unit_price_text, sales_channel')
  .in('id', allIds);

if (error) {
  console.error(error.message);
  process.exit(1);
}

const byId = new Map((products ?? []).map((p) => [p.id, p]));
const generatedAt = new Date().toISOString();

const retailSnapshot = retailSeed.map((s) => {
  const p = byId.get(s.id);
  if (!p) throw new Error(`missing product ${s.id}`);
  return {
    product_id: s.id,
    slug: p.slug,
    price_before: Number(p.price),
    new_price: s.newPrice,
    compare_at_price:
      p.compare_at_price != null ? Number(p.compare_at_price) : null,
    unit_price_text: p.unit_price_text ?? null,
  };
});

fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
const snapshotJson = path.join(
  SNAPSHOT_DIR,
  'tek_lezzet_v2_retail_36_pre_go_live.json'
);
fs.writeFileSync(
  snapshotJson,
  JSON.stringify({ generatedAt, rows: retailSnapshot }, null, 2)
);

// —— Retail rollback ——
const retailRollbackLines = retailSnapshot.map(
  (r) =>
    `  ('${r.product_id}'::uuid, '${r.slug.replace(/'/g, "''")}', ${r.price_before}, ${sqlNullableNumeric(r.compare_at_price)}, ${sqlStr(r.unit_price_text)})`
);

const retailRollbackSql = `-- =============================================================================
-- Tek Lezzet V2 — 36 tekli retail GERİ ALMA (price + compare_at_price + unit_price_text)
-- Üretim: scripts/generate-v2-price-rollback-sql.mjs (${generatedAt})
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
${retailRollbackLines.join(',\n')};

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
`;

fs.writeFileSync(
  path.join(SQL_DIR, 'tek_lezzet_v2_retail_product_prices_rollback.sql'),
  retailRollbackSql
);

// —— Multipack rollback (price only; compare_at unchanged in go-live) ——
const mpLines = multipackSeed.map((s) => {
  const p = byId.get(s.id);
  const slug = p?.slug ?? s.slug;
  return `  ('${s.id}'::uuid, '${slug.replace(/'/g, "''")}', ${s.priceBefore}, ${s.priceAfter})`;
});

const multipackRollbackSql = `-- =============================================================================
-- Tek Lezzet V2 — 35 çoklu paket GERİ ALMA (price → price_before)
-- Üretim: scripts/generate-v2-price-rollback-sql.mjs (${generatedAt})
-- =============================================================================

SET lock_timeout = '5s';
SET statement_timeout = '120s';

BEGIN;

CREATE TEMP TABLE _v2_multipack_rollback (
  product_id uuid PRIMARY KEY,
  slug text NOT NULL,
  restore_price numeric(12,2) NOT NULL,
  expected_after numeric(12,2) NOT NULL
) ON COMMIT DROP;

INSERT INTO _v2_multipack_rollback (product_id, slug, restore_price, expected_after)
VALUES
${mpLines.join(',\n')};

DO $$
DECLARE bad int;
BEGIN
  SELECT COUNT(*) INTO bad
  FROM _v2_multipack_rollback r
  JOIN public.products p ON p.id = r.product_id
  WHERE p.price IS DISTINCT FROM r.expected_after;
  IF bad > 0 THEN
    RAISE EXCEPTION 'rollback_preflight: % paket go-live fiyatında değil (önce multipack go-live SQL uygulandı mı?)', bad;
  END IF;
END $$;

UPDATE public.products p
SET price = r.restore_price
FROM _v2_multipack_rollback r
WHERE p.id = r.product_id;

COMMIT;
`;

fs.writeFileSync(
  path.join(SQL_DIR, 'tek_lezzet_v2_multipack_prices_rollback.sql'),
  multipackRollbackSql
);

// —— Patch retail go-live SQL with price_before preflight ——
const insertValues = retailSnapshot
  .map(
    (r) =>
      `  ('${r.product_id}'::uuid, ${r.price_before}, ${r.new_price})`
  )
  .join(',\n');

const patchedRetailGoLive = `-- =============================================================================
-- Tek Lezzet V2 — products.price güncellemesi (36 tekli SKU)
-- MANUEL: Site canlıya alındıktan SONRA çalıştırın.
-- price_before: snapshots/tek_lezzet_v2_retail_36_pre_go_live.json (${generatedAt.slice(0, 10)})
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
${insertValues};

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
`;

fs.writeFileSync(retailGoLivePath, patchedRetailGoLive);

// compare_at promo badge risk (after go-live price)
let falsePromoRisk = 0;
for (const r of retailSnapshot) {
  const cmp = r.compare_at_price;
  if (cmp != null && cmp > r.new_price) {
    falsePromoRisk++;
    console.warn(
      `PROMO_RISK slug=${r.slug} compare_at=${cmp} > new_price=${r.new_price}`
    );
  }
}

console.log(
  JSON.stringify({
    ok: true,
    snapshot: snapshotJson,
    retailRollback: 'tek_lezzet_v2_retail_product_prices_rollback.sql',
    multipackRollback: 'tek_lezzet_v2_multipack_prices_rollback.sql',
    retailGoLivePatched: true,
    falsePromoAfterGoLive: falsePromoRisk,
  })
);