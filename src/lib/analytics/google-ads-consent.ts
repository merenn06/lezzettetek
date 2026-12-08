import { getGtag } from '@/lib/analytics/gtag';
import type { GtagFn } from '@/lib/analytics/gtag';
import type { MarketingConsentChoice } from '@/lib/meta/consent';
/** Toptan telefon dönüşümü hesabı — AW config yalnızca onay sonrası. */
export const GOOGLE_ADS_WHOLESALE_ACCOUNT_ID = 'AW-17844664448';

let wholesaleAdsConfigApplied = false;

export function resetGoogleAdsConsentStateForTests(): void {
  wholesaleAdsConfigApplied = false;
}

export function isGoogleAdsWholesaleConfigApplied(): boolean {
  return wholesaleAdsConfigApplied;
}

function updateAdsConsentSignals(
  gtag: GtagFn,
  consent: Exclude<MarketingConsentChoice, never>
): void {
  const granted = consent === 'granted';
  gtag('consent', 'update', {
    ad_storage: granted ? 'granted' : 'denied',
    ad_user_data: granted ? 'granted' : 'denied',
    ad_personalization: granted ? 'granted' : 'denied',
  });
}

/**
 * Google Ads (AW) ölçümü — yalnızca pazarlama çerezi onayına bağlı.
 * GA4 layout'ta ayrı config edilir; tek gtag / dataLayer.
 */
export function syncGoogleAdsMeasurement(
  consent: MarketingConsentChoice | null
): void {
  const gtag = getGtag();
  if (!gtag) return;

  if (consent === 'granted') {
    updateAdsConsentSignals(gtag, 'granted');
    if (!wholesaleAdsConfigApplied) {
      gtag('config', GOOGLE_ADS_WHOLESALE_ACCOUNT_ID);
      wholesaleAdsConfigApplied = true;
    }
    return;
  }

  updateAdsConsentSignals(gtag, 'denied');
  wholesaleAdsConfigApplied = false;
}