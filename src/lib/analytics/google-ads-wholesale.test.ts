import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  GOOGLE_ADS_WHOLESALE_PHONE_SEND_TO,
  recordWholesalePhoneConversionSent,
  resetWholesalePhoneConversionDedupeForTests,
  sendGoogleAdsWholesalePhoneConversion,
  shouldFireWholesalePhoneConversion,
  trackWholesalePhoneClickConversion,
} from './google-ads-wholesale';
import { META_CONSENT_STORAGE_KEY } from '@/lib/meta/consent';

function withBrowserShim(
  consent: 'granted' | 'denied' | null,
  onGtag: (...args: unknown[]) => void,
  fn: () => void
): void {
  const prev = globalThis.window;
  const storage = new Map<string, string>();
  if (consent) storage.set(META_CONSENT_STORAGE_KEY, consent);
  // @ts-expect-error test shim
  globalThis.window = {
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => {
        storage.set(k, v);
      },
    },
    gtag: onGtag,
  };
  try {
    fn();
  } finally {
    globalThis.window = prev;
  }
}

describe('google ads wholesale phone conversion', () => {
  afterEach(() => {
    resetWholesalePhoneConversionDedupeForTests();
  });

  it('uses expected send_to', () => {
    assert.equal(
      GOOGLE_ADS_WHOLESALE_PHONE_SEND_TO,
      'AW-17844664448/2lAHCIKW1ccdEIDx_7xC'
    );
  });

  it('sends conversion event via gtag', () => {
    const calls: unknown[] = [];
    const mockGtag = (...args: unknown[]) => {
      calls.push(args);
    };
    sendGoogleAdsWholesalePhoneConversion(mockGtag);
    assert.deepEqual(calls, [
      [
        'event',
        'conversion',
        { send_to: 'AW-17844664448/2lAHCIKW1ccdEIDx_7xC' },
      ],
    ]);
  });

  it('dedupes within short window', () => {
    resetWholesalePhoneConversionDedupeForTests();
    const t0 = 1_000_000;
    assert.equal(shouldFireWholesalePhoneConversion(t0), true);
    recordWholesalePhoneConversionSent(t0);
    assert.equal(shouldFireWholesalePhoneConversion(t0 + 500), false);
    assert.equal(shouldFireWholesalePhoneConversion(t0 + 1_500), true);
  });

  it('skips when marketing consent denied', () => {
    const calls: unknown[] = [];
    withBrowserShim('denied', (...args) => calls.push(args), () => {
      trackWholesalePhoneClickConversion();
    });
    assert.equal(calls.length, 0);
  });

  it('skips when marketing consent not set', () => {
    const calls: unknown[] = [];
    withBrowserShim(null, (...args) => calls.push(args), () => {
      trackWholesalePhoneClickConversion();
    });
    assert.equal(calls.length, 0);
  });
});