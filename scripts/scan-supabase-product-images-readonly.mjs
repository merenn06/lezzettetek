/**
 * Salt okunur: retail ürün image_url / image_url_2 listesi (Storage URL'leri).
 * Görseller indirilmez; canlıda manuel/ayrı OCR taraması için çıktı üretir.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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
  console.error('SKIP: Supabase env eksik');
  process.exit(2);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

const { data, error } = await sb
  .from('products')
  .select('id, slug, sales_channel, image_url, image_url_2')
  .in('sales_channel', ['retail', 'campaign_995'])
  .eq('is_active', true);

if (error) {
  console.error(error.message);
  process.exit(1);
}

const storageHosts = ['supabase.co/storage', '/storage/v1/object/public/'];
const rows = (data ?? []).filter((p) => {
  const u = `${p.image_url ?? ''} ${p.image_url_2 ?? ''}`;
  return storageHosts.some((h) => u.includes(h));
});

console.log(`storage_image_products=${rows.length}`);
for (const p of rows.slice(0, 5)) {
  console.log(`sample slug=${p.slug} channel=${p.sales_channel}`);
}

const suspectSlugRe = /banner|kampanya|kargo|hero|promo|poster/i;
const suspects = rows.filter(
  (p) =>
    suspectSlugRe.test(p.slug ?? '') ||
    suspectSlugRe.test(p.image_url ?? '') ||
    suspectSlugRe.test(p.image_url_2 ?? '')
);
console.log(`storage_url_suspect_slugs=${suspects.length}`);
for (const p of suspects.slice(0, 30)) {
  console.log(
    JSON.stringify({
      slug: p.slug,
      sales_channel: p.sales_channel,
      page:
        p.sales_channel === 'campaign_995'
          ? '/995-kampanyasi/[slug]'
          : '/urunlerimiz/[slug]',
      image_url: p.image_url,
    })
  );
}