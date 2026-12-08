/**
 * Tek seferlik: iyzico SUCCESS olup callback kaçıran siparişi kurtarır (tekrar tahsilat yok).
 *
 * Sunucuda (deploy sonrası, production .env ile):
 *   npx tsx scripts/iyzico-reconcile-stuck-order.ts \
 *     --order-id d1b28074-ca71-4fd9-9ab5-c114219b2475 \
 *     --payment-id 4347839396 \
 *     --amount 2795
 *
 * Kısmi hata sonrası güvenle yeniden çalıştırılabilir (paid + idempotent fulfillment).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { recoverStuckIyzicoPaidOrder } from '../src/lib/payment/iyzico-recover-stuck-paid-order';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnvFile(filePath: string) {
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

function parseArgs(argv: string[]) {
  const out: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      out[key] = next;
      i++;
    } else {
      out[key] = 'true';
    }
  }
  return out;
}

loadEnvFile(path.join(__dirname, '../.env.local'));
loadEnvFile(path.join(__dirname, '../.env'));

const args = parseArgs(process.argv.slice(2));
const orderId = args['order-id']?.trim();
const paymentId = args['payment-id']?.trim();
const amount = Number(args['amount']);

if (!orderId || !paymentId || !Number.isFinite(amount) || amount <= 0) {
  console.error(
    'Kullanım: npx tsx scripts/iyzico-reconcile-stuck-order.ts --order-id <uuid> --payment-id <id> --amount <tutar>'
  );
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
if (!url || !serviceKey) {
  console.error('NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli');
  process.exit(1);
}

const sb = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const result = await recoverStuckIyzicoPaidOrder(sb, {
  orderId,
  iyzicoPaymentId: paymentId,
  expectedPaidPrice: amount,
});

console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);