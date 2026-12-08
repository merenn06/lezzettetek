import { NextRequest, NextResponse } from 'next/server';
import { verifyOrderViewAccessToken } from '@/lib/orders/order-access-token';
import {
  buildOrderViewCookieValue,
  orderViewCookieOptions,
  ORDER_VIEW_COOKIE_NAME,
} from '@/lib/orders/order-view-cookie';
import { buildThankYouPagePath } from '@/lib/orders/order-view-url';
import { supabase } from '@/lib/supabaseClient';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function siteOrigin(req: NextRequest): string {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  const forwardedHost = req.headers.get('x-forwarded-host');
  if (forwardedProto && forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return req.nextUrl.origin;
}

/** Görüntüleme token'ını HttpOnly cookie'ye alır; teşekkür URL'sini temizler. Ödeme token kabul edilmez. */
export async function GET(req: NextRequest): Promise<NextResponse> {
  const orderId = req.nextUrl.searchParams.get('orderId')?.trim();
  const viewToken = req.nextUrl.searchParams.get('viewToken')?.trim();

  if (!orderId || !viewToken || !supabase) {
    return NextResponse.redirect(new URL('/tesekkurler', siteOrigin(req)), { status: 303 });
  }

  const { data, error } = await supabase
    .from('orders')
    .select('id, created_at')
    .eq('id', orderId)
    .maybeSingle();

  if (error || !data?.created_at) {
    return NextResponse.redirect(new URL('/tesekkurler', siteOrigin(req)), { status: 303 });
  }

  const createdAt = String(data.created_at);
  if (!verifyOrderViewAccessToken(orderId, createdAt, viewToken)) {
    return NextResponse.redirect(new URL('/tesekkurler', siteOrigin(req)), { status: 303 });
  }

  const secure = req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';
  const paymentReview = req.nextUrl.searchParams.get('payment_review') === '1';
  const redirect = NextResponse.redirect(
    new URL(buildThankYouPagePath(orderId, { paymentReview }), siteOrigin(req)),
    { status: 303 }
  );
  redirect.cookies.set(
    ORDER_VIEW_COOKIE_NAME,
    buildOrderViewCookieValue(orderId, viewToken),
    orderViewCookieOptions(secure)
  );
  return redirect;
}