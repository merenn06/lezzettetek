/**
 * Salt okunur: post-go-live fiyat SQL preflight (DB'ye yazmaz).
 * node scripts/post-go-live-price-readonly-check.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SQL_DIR = path.join(__dirname, '../supabase/sql');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split('\n')) {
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
loadEnvFile(path.join(__dirname, '../.env'));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

if (!url || !key) {
  console.error('SKIP: NEXT_PUBLIC_SUPABASE_URL veya Supabase anahtarı yok (.env.local).');
  process.exit(2);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

const UUID_RE =
  /'([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})'::uuid,\s*(\d+(?:\.\d+)?)/gi;

function parseRetailSeed(sql) {
  const out = new Map();
  let m;
  while ((m = UUID_RE.exec(sql)) !== null) {
    out.set(m[1], Number(m[2]));
  }
  return out;
}

function parseMultipackSeed(sql) {
  const rows = [];
  const lineRe =
    /\('([0-9a-f-]{36})'::uuid,\s*'([^']+)',\s*(\d+(?:\.\d+)?),\s*(\d+(?:\.\d+)?)\)/gi;
  let m;
  while ((m = lineRe.exec(sql)) !== null) {
    rows.push({
      id: m[1],
      slug: m[2],
      priceBefore: Number(m[3]),
      priceAfter: Number(m[4]),
    });
  }
  return rows;
}

const retailSql = fs.readFileSync(
  path.join(SQL_DIR, 'tek_lezzet_v2_retail_product_prices_post_go_live.sql'),
  'utf8'
);
const multipackSql = fs.readFileSync(
  path.join(SQL_DIR, 'tek_lezzet_v2_multipack_prices_minus_100_post_go_live.sql'),
  'utf8'
);

const retailNew = parseRetailSeed(retailSql);
const multipack = parseMultipackSeed(multipackSql);

const allIds = [
  ...new Set([...retailNew.keys(), ...multipack.map((r) => r.id)]),
];

const { data: products, error } = await sb
  .from('products')
  .select(
    'id, slug, name, price, compare_at_price, unit_price_text, sales_channel, is_active, image_url, image_url_2'
  )
  .in('id', allIds);

if (error) {
  console.error('DB read error:', error.message);
  process.exit(1);
}

const byId = new Map((products ?? []).map((p) => [p.id, p]));

console.log('--- Retail tekli (36): mevcut price vs SQL new_price ---');
let retailOk = 0;
let retailMismatch = 0;
const retailIssues = [];

for (const [id, newPrice] of retailNew) {
  const p = byId.get(id);
  if (!p) {
    retailIssues.push({ id, issue: 'uuid_not_found' });
    continue;
  }
  const cur = Number(p.price);
  if (cur === newPrice) {
    retailOk++;
    retailIssues.push({
      slug: p.slug,
      note: 'already_at_new_price',
      price: cur,
    });
    continue;
  }
  // SQL assumes current is "old" until UPDATE; we only flag if compare_at would mislead after UPDATE
  const compare = p.compare_at_price != null ? Number(p.compare_at_price) : null;
  if (compare != null && compare > 0 && compare <= newPrice) {
    retailIssues.push({
      slug: p.slug,
      issue: 'compare_at_not_above_new_price',
      price: cur,
      newPrice,
      compare_at_price: compare,
    });
  }
  retailOk++;
}

console.log(`Retail rows loaded: ${retailNew.size}, found in DB: ${products?.length ?? 0}`);
const compareProblems = retailIssues.filter((i) => i.issue === 'compare_at_not_above_new_price');
console.log(`compare_at_price risk (<= new price): ${compareProblems.length}`);
if (compareProblems.length) {
  for (const row of compareProblems.slice(0, 15)) {
    console.log(JSON.stringify(row));
  }
}

console.log('\n--- Multipack (35): mevcut price vs SQL price_before ---');
let mpOk = 0;
let mpFail = 0;
const mpFails = [];

for (const row of multipack) {
  const p = byId.get(row.id);
  if (!p) {
    mpFail++;
    mpFails.push({ slug: row.slug, issue: 'uuid_not_found' });
    continue;
  }
  const cur = Number(p.price);
  if (p.slug !== row.slug) {
    mpFail++;
    mpFails.push({ slug: row.slug, issue: 'slug_mismatch', dbSlug: p.slug });
    continue;
  }
  if (cur !== row.priceBefore) {
    mpFail++;
    mpFails.push({
      slug: row.slug,
      issue: 'price_before_mismatch',
      dbPrice: cur,
      expectedBefore: row.priceBefore,
      sqlAfter: row.priceAfter,
    });
    continue;
  }
  const compare = p.compare_at_price != null ? Number(p.compare_at_price) : null;
  if (compare != null && compare > 0 && compare <= row.priceAfter) {
    mpFails.push({
      slug: row.slug,
      issue: 'compare_at_not_above_new_multipack',
      compare_at_price: compare,
      priceAfter: row.priceAfter,
    });
  }
  mpOk++;
}

console.log(`Multipack OK (price_before match): ${mpOk}/${multipack.length}`);
console.log(`Multipack hard failures: ${mpFail}`);
for (const f of mpFails.filter((x) => x.issue?.includes('mismatch') || x.issue === 'uuid_not_found').slice(0, 20)) {
  console.log(JSON.stringify(f));
}

console.log('\n--- unit_price_text sample (retail tekli, ilk 10) ---');
let i = 0;
for (const [id] of retailNew) {
  if (i >= 10) break;
  const p = byId.get(id);
  if (p) {
    console.log(`${p.slug}: unit_price_text=${JSON.stringify(p.unit_price_text)} price=${p.price}`);
  }
  i++;
}

process.exit(mpFail > 0 ? 1 : 0);