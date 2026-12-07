import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  PREVIEW_ONLINE_PAYMENT_DISCOUNT,
  buildPublicOnlinePaymentDiscountPayload,
  getStorefrontOnlinePaymentDiscountSettings,
  isOnlinePaymentDiscountLocalPreview,
} from './online-discount-preview';
import {
  resolveOnlinePaymentDiscountPercent,
  type OnlinePaymentDiscountSettings,
} from './online-discount-settings';

const ENV_KEY = 'NEXT_PUBLIC_ONLINE_PAYMENT_DISCOUNT_PREVIEW';

describe('online payment discount local preview', () => {
  afterEach(() => {
    delete process.env[ENV_KEY];
    delete process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW;
  });

  it('preview flag is off by default', () => {
    delete process.env[ENV_KEY];
    delete process.env.ONLINE_PAYMENT_DISCOUNT_PREVIEW;
    assert.equal(isOnlinePaymentDiscountLocalPreview(), false);
  });

  it('preview exposes active %3 storefront payload', () => {
    process.env[ENV_KEY] = '1';
    assert.equal(isOnlinePaymentDiscountLocalPreview(), true);
    const settings = getStorefrontOnlinePaymentDiscountSettings({
      isEnabled: false,
      discountPercent: 3,
      maxDiscountAmount: 100,
      minCartAmount: 0,
      liveActivated: false,
    });
    assert.deepEqual(settings, PREVIEW_ONLINE_PAYMENT_DISCOUNT);
    const pub = buildPublicOnlinePaymentDiscountPayload(settings);
    assert.equal(pub.active, true);
    assert.equal(pub.percent, 3);
    assert.equal(pub.previewMode, true);
  });

  it('preview does not apply real charge discount on server', () => {
    process.env[ENV_KEY] = '1';
    const pct = resolveOnlinePaymentDiscountPercent('iyzico', PREVIEW_ONLINE_PAYMENT_DISCOUNT);
    assert.equal(pct, 0);
  });

  it('when live discount disabled, public API hides notices', () => {
    const off: OnlinePaymentDiscountSettings = {
      isEnabled: false,
      discountPercent: 3,
      maxDiscountAmount: 100,
      minCartAmount: 0,
      liveActivated: false,
    };
    const pub = buildPublicOnlinePaymentDiscountPayload(off);
    assert.equal(pub.active, false);
    assert.equal(pub.percent, 0);
  });
});