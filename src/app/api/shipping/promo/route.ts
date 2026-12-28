import { NextResponse } from 'next/server';
import {
  freeShippingPromoRemainingMs,
  isFreeShippingPromoActive,
} from '@/lib/shipping/free-shipping-promo';

export const dynamic = 'force-dynamic';

/** Kampanya durumu sunucu saatine göre belirlenir; tarayıcı saati kullanılmaz. */
export async function GET() {
  const now = new Date();
  return NextResponse.json(
    {
      active: isFreeShippingPromoActive(now),
      remainingMs: freeShippingPromoRemainingMs(now),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
