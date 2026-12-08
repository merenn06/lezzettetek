'use client';

import { useEffect } from 'react';

const SENSITIVE_KEYS = new Set([
  'access',
  'viewtoken',
  'paymentaccesstoken',
  'orderviewtoken',
  'token',
]);

/** Analytics / referrer sızıntısını azaltmak için hassas query parametrelerini adres çubuğundan kaldırır. */
export default function ThankYouSensitiveQueryScrub() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const url = new URL(window.location.href);
      let changed = false;
      for (const key of [...url.searchParams.keys()]) {
        if (SENSITIVE_KEYS.has(key.toLowerCase())) {
          url.searchParams.delete(key);
          changed = true;
        }
      }
      if (changed) {
        window.history.replaceState(window.history.state, '', url.toString());
      }
    } catch {
      // ignore
    }
  }, []);

  return null;
}