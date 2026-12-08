/**
 * Tek seferlik: iyzico SUCCESS olup callback kaçıran siparişi kurtarır (tekrar tahsilat yok).
 *
 * Sunucuda (deploy sonrası, production .env ile):
 *   npx tsx scripts/iyzico-reconcile-stuck-order.ts \
 *     --order-id d1b28074-ca71-4fd9-9ab5-c114219b2475 \
 *     --payment-id 4347839396 \
 *     --amount 2795
 *
 * Modül / env doğrulama (DB veya iyzico çağrısı yok):
 *   npx tsx scripts/iyzico-reconcile-stuck-order.ts --dry-run
 *
 * Kısmi hata sonrası güvenle yeniden çalıştırılabilir (paid + idempotent fulfillment).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.join(__dirname, '..');
const ENV_LOCAL_PATH = path.join(PROJECT_ROOT, '.env.local');
const ENV_PATH = path.join(PROJECT_ROOT, '.env');

function loadEnvFile(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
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
  return true;
}

function loadProjectEnv(): { envLocalLoaded: boolean; envLoaded: boolean } {
  return {
    envLocalLoaded: loadEnvFile(ENV_LOCAL_PATH),
    envLoaded: loadEnvFile(ENV_PATH),
  };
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

function printUsage(): void {
  console.error(
    'Kullanım: npx tsx scripts/iyzico-reconcile-stuck-order.ts --order-id <uuid> --payment-id <id> --amount <tutar>'
  );
  console.error(
    '         npx tsx scripts/iyzico-reconcile-stuck-order.ts --dry-run'
  );
}

async function main(): Promise<number> {
  const envStatus = loadProjectEnv();
  const args = parseArgs(process.argv.slice(2));
  const dryRun = args['dry-run'] === 'true';

  if (dryRun) {
    await import('../src/lib/payment/iyzico-recover-stuck-paid-order');
    console.log(
      JSON.stringify(
        {
          ok: true,
          mode: 'dry-run',
          projectRoot: PROJECT_ROOT,
          envFiles: {
            '.env.local': envStatus.envLocalLoaded ? ENV_LOCAL_PATH : null,
            '.env': envStatus.envLoaded ? ENV_PATH : null,
          },
          envPresent: {
            NEXT_PUBLIC_SUPABASE_URL: Boolean(
              process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
            ),
            SUPABASE_SERVICE_ROLE_KEY: Boolean(
              process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
            ),
            IYZI_API_KEY: Boolean(process.env.IYZI_API_KEY?.trim()),
            IYZI_SECRET_KEY: Boolean(process.env.IYZI_SECRET_KEY?.trim()),
          },
          recoverModuleImport: 'ok',
        },
        null,
        2
      )
    );
    return 0;
  }

  const orderId = args['order-id']?.trim();
  const paymentId = args['payment-id']?.trim();
  const amount = Number(args['amount']);

  if (!orderId || !paymentId || !Number.isFinite(amount) || amount <= 0) {
    printUsage();
    return 1;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) {
    console.error(
      'NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli (.env.local)'
    );
    return 1;
  }

  const { recoverStuckIyzicoPaidOrder } = await import(
    '../src/lib/payment/iyzico-recover-stuck-paid-order'
  );

  const sb = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const result = await recoverStuckIyzicoPaidOrder(sb, {
    orderId,
    iyzicoPaymentId: paymentId,
    expectedPaidPrice: amount,
  });

  console.log(JSON.stringify(result, null, 2));
  return result.ok ? 0 : 1;
}

main()
  .then((code) => {
    process.exit(code);
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;
    console.error('[iyzico-reconcile-stuck-order] fatal:', message);
    if (stack) console.error(stack);
    process.exit(1);
  });