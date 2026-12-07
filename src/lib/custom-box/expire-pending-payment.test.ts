import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getPendingPaymentTtlMs } from './expire-pending-payment';

describe('pending payment expiry TTL', () => {
  it('defaults to 120 minutes when env unset', () => {
    const prev = process.env.CUSTOM_BOX_PENDING_PAYMENT_TTL_MINUTES;
    delete process.env.CUSTOM_BOX_PENDING_PAYMENT_TTL_MINUTES;
    assert.equal(getPendingPaymentTtlMs(), 120 * 60_000);
    if (prev !== undefined) process.env.CUSTOM_BOX_PENDING_PAYMENT_TTL_MINUTES = prev;
  });

  it('enforces minimum 15 minutes', () => {
    const prev = process.env.CUSTOM_BOX_PENDING_PAYMENT_TTL_MINUTES;
    process.env.CUSTOM_BOX_PENDING_PAYMENT_TTL_MINUTES = '5';
    assert.equal(getPendingPaymentTtlMs(), 120 * 60_000);
    if (prev !== undefined) process.env.CUSTOM_BOX_PENDING_PAYMENT_TTL_MINUTES = prev;
    else delete process.env.CUSTOM_BOX_PENDING_PAYMENT_TTL_MINUTES;
  });
});