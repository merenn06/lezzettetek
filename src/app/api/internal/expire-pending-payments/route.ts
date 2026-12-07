import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabaseClient';
import { expireStalePendingPaymentOrders } from '@/lib/custom-box/expire-pending-payment';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function isAuthorized(req: Request): boolean {
  const secret = process.env.CUSTOM_BOX_CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get('authorization');
  if (header === `Bearer ${secret}`) return true;
  const cronHeader = req.headers.get('x-cron-secret');
  return cronHeader === secret;
}

/** Harici cron (Vercel vb.) ile çağrılır; canlı DB'ye dokunmadan yapılandırılabilir. */
export async function POST(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ success: false, error: 'Yetkisiz' }, { status: 401 });
  }

  if (!supabase) {
    return NextResponse.json({ success: false, error: 'Supabase yok' }, { status: 500 });
  }

  try {
    const result = await expireStalePendingPaymentOrders(supabase);
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Hata' },
      { status: 500 }
    );
  }
}