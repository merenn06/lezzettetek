import { getGtag } from '@/lib/analytics/gtag';
import type { GtagFn } from '@/lib/analytics/gtag';
import { hasMetaAdvertisingConsent } from '@/lib/meta/consent';
import { GOOGLE_ADS_WHOLESALE_ACCOUNT_ID } from '@/lib/analytics/google-ads-consent';

/** Google Ads — toptan satış telefon tıklaması dönüşümü */
export { GOOGLE_ADS_WHOLESALE_ACCOUNT_ID };
export const GOOGLE_ADS_WHOLESALE_PHONE_LABEL = '2lAHCIKW1ccdEIDx_7xC';
export const GOOGLE_ADS_WHOLESALE_PHONE_SEND_TO = `${GOOGLE_ADS_WHOLESALE_ACCOUNT_ID}/${GOOGLE_ADS_WHOLESALE_PHONE_LABEL}`;

const DEDUPE_MS = 1_500;
let lastFiredAt = 0;

export function resetWholesalePhoneConversionDedupeForTests(): void {
  lastFiredAt = 0;
}

export function recordWholesalePhoneConversionSent(nowMs: number = Date.now()): void {
  lastFiredAt = nowMs;
}

export function shouldFireWholesalePhoneConversion(nowMs: number = Date.now()): boolean {
  return nowMs - lastFiredAt >= DEDUPE_MS;
}

export function sendGoogleAdsWholesalePhoneConversion(gtag: GtagFn): void {
  gtag('event', 'conversion', {
    send_to: GOOGLE_ADS_WHOLESALE_PHONE_SEND_TO,
  });
}

/**
 * Toptan satış sayfası tel: tıklaması — reklam çerezi onayı + gtag varsa gönderir.
 * Hata veya blok durumunda arama akışına müdahale etmez.
 */
export function trackWholesalePhoneClickConversion(): void {
  if (typeof window === 'undefined') return;
  if (!hasMetaAdvertisingConsent()) return;
  if (!shouldFireWholesalePhoneConversion()) return;

  const gtag = getGtag();
  if (!gtag) return;

  try {
    sendGoogleAdsWholesalePhoneConversion(gtag);
    recordWholesalePhoneConversionSent();
  } catch {
    // reklam engelleyici / gtag hatası — tel: navigasyonu devam eder
  }
}