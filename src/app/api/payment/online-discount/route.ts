import { NextResponse } from 'next/server';
import { fetchOnlinePaymentDiscountSettings } from '@/lib/payment/online-discount-settings';
import {
  buildPublicOnlinePaymentDiscountPayload,
  getStorefrontOnlinePaymentDiscountSettings,
} from '@/lib/payment/online-discount-preview';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const live = await fetchOnlinePaymentDiscountSettings();
    const settings = getStorefrontOnlinePaymentDiscountSettings(live);
    return NextResponse.json(buildPublicOnlinePaymentDiscountPayload(settings));
  } catch {
    return NextResponse.json({
      success: true,
      active: false,
      percent: 0,
      previewMode: false,
    });
  }
}