import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  clearOnlinePaymentDiscountSettingsCache,
  DEFAULT_ONLINE_PAYMENT_DISCOUNT,
  fetchOnlinePaymentDiscountSettings,
} from '@/lib/payment/online-discount-settings';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sb =
  supabaseUrl && supabaseServiceKey ? createClient(supabaseUrl, supabaseServiceKey) : null;

const ALLOWED_ROLES = new Set(['admin', 'staff']);

async function requireAdminSession(): Promise<boolean> {
  const auth = await createSupabaseServerClient();
  const {
    data: { session },
  } = await auth.auth.getSession();
  if (!session) return false;
  const { data: profile } = await auth
    .from('profiles')
    .select('role')
    .eq('id', session.user.id)
    .maybeSingle();
  const role = profile?.role ? String(profile.role).trim().toLowerCase() : '';
  return ALLOWED_ROLES.has(role);
}

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await requireAdminSession())) {
    return NextResponse.json({ success: false, error: 'Yetkisiz' }, { status: 403 });
  }
  const settings = await fetchOnlinePaymentDiscountSettings();
  return NextResponse.json({ success: true, settings });
}

export async function PUT(req: Request) {
  if (!(await requireAdminSession())) {
    return NextResponse.json({ success: false, error: 'Yetkisiz' }, { status: 403 });
  }
  if (!sb) {
    return NextResponse.json(
      { success: false, error: 'Supabase veya migration eksik.' },
      { status: 500 }
    );
  }

  try {
    const body = await req.json();
    const isEnabled = body.isEnabled === true;
    const discountPercent = Number(body.discountPercent ?? DEFAULT_ONLINE_PAYMENT_DISCOUNT.discountPercent);
    const maxDiscountAmount = Number(
      body.maxDiscountAmount ?? DEFAULT_ONLINE_PAYMENT_DISCOUNT.maxDiscountAmount
    );
    const minCartAmount = Number(
      body.minCartAmount ?? DEFAULT_ONLINE_PAYMENT_DISCOUNT.minCartAmount
    );
    const wantLive = body.liveActivated === true;
    const confirmLive = body.confirmLiveActivation === true;

    if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 50) {
      return NextResponse.json(
        { success: false, error: 'İndirim oranı 0–50 arasında olmalıdır.' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(maxDiscountAmount) || maxDiscountAmount < 0 || maxDiscountAmount > 10_000) {
      return NextResponse.json(
        { success: false, error: 'Maksimum indirim 0–10000 TL arasında olmalıdır.' },
        { status: 400 }
      );
    }
    if (!Number.isFinite(minCartAmount) || minCartAmount < 0 || minCartAmount > 100_000) {
      return NextResponse.json(
        { success: false, error: 'Minimum sepet tutarı geçersiz.' },
        { status: 400 }
      );
    }

    let liveActivated = false;
    if (wantLive) {
      if (!confirmLive) {
        return NextResponse.json(
          {
            success: false,
            error: 'Canlı aktivasyon için onay kutusunu işaretleyin.',
            requiresConfirm: true,
          },
          { status: 400 }
        );
      }
      if (!isEnabled) {
        return NextResponse.json(
          { success: false, error: 'Canlıya almadan önce indirimi etkinleştirin.' },
          { status: 400 }
        );
      }
      liveActivated = true;
    }

    const { error } = await sb.from('online_payment_discount_settings').upsert({
      id: 1,
      is_enabled: isEnabled,
      discount_percent: round2(discountPercent),
      max_discount_amount: round2(maxDiscountAmount),
      min_cart_amount: round2(minCartAmount),
      live_activated: liveActivated,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    clearOnlinePaymentDiscountSettingsCache();
    const settings = await fetchOnlinePaymentDiscountSettings();
    return NextResponse.json({ success: true, settings });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Kayıt hatası' },
      { status: 500 }
    );
  }
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}