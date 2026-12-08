import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  isGoogleAdsWholesaleConfigApplied,
  resetGoogleAdsConsentStateForTests,
  syncGoogleAdsMeasurement,
} from './google-ads-consent';
import { GOOGLE_ADS_WHOLESALE_ACCOUNT_ID } from './google-ads-consent';

describe('google ads consent sync', () => {
  afterEach(() => {
    resetGoogleAdsConsentStateForTests();
  });

  it('does not config AW until granted', () => {
    const calls: unknown[] = [];
    // @ts-expect-error test shim
    globalThis.window = {
      gtag: (...args: unknown[]) => calls.push(args),
    };

    syncGoogleAdsMeasurement('denied');
    syncGoogleAdsMeasurement(null);

    const configCalls = calls.filter(
      (c) => Array.isArray(c) && c[0] === 'config'
    );
    assert.equal(configCalls.length, 0);
    assert.equal(isGoogleAdsWholesaleConfigApplied(), false);

    delete (globalThis as { window?: unknown }).window;
  });

  it('configs AW once on grant and denies on revoke', () => {
    const calls: unknown[] = [];
    // @ts-expect-error test shim
    globalThis.window = {
      gtag: (...args: unknown[]) => calls.push(args),
    };

    syncGoogleAdsMeasurement('granted');
    assert.equal(isGoogleAdsWholesaleConfigApplied(), true);
    syncGoogleAdsMeasurement('granted');

    const configCalls = calls.filter(
      (c) => Array.isArray(c) && c[0] === 'config'
    );
    assert.equal(configCalls.length, 1);
    assert.deepEqual(configCalls[0], ['config', GOOGLE_ADS_WHOLESALE_ACCOUNT_ID]);

    syncGoogleAdsMeasurement('denied');
    assert.equal(isGoogleAdsWholesaleConfigApplied(), false);

    const denyUpdate = calls.find(
      (c) =>
        Array.isArray(c) &&
        c[0] === 'consent' &&
        c[1] === 'update' &&
        (c[2] as { ad_storage?: string })?.ad_storage === 'denied'
    );
    assert.ok(denyUpdate);

    delete (globalThis as { window?: unknown }).window;
  });
});