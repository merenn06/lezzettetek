'use client';

import { useEffect } from 'react';
import {
  MARKETING_CONSENT_CHANGED_EVENT,
  readMarketingConsentFromStorage,
} from '@/lib/meta/consent';
import { syncGoogleAdsMeasurement } from '@/lib/analytics/google-ads-consent';

/** Önceden onay vermiş kullanıcılar + banner sonrası AW config / consent güncellemesi. */
export default function GoogleAdsConsentSync() {
  useEffect(() => {
    const apply = () => {
      syncGoogleAdsMeasurement(readMarketingConsentFromStorage());
    };

    apply();

    const onConsentChanged = () => apply();
    window.addEventListener(MARKETING_CONSENT_CHANGED_EVENT, onConsentChanged);
    return () => {
      window.removeEventListener(MARKETING_CONSENT_CHANGED_EVENT, onConsentChanged);
    };
  }, []);

  return null;
}