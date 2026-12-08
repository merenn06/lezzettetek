import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isOrderPayableForIyzicoCapture } from './iyzico-payable-order';

/** Reconcile mantığı payable kuralına bağlı — entegrasyon service role ile staging'de. */
describe('reconcile paid order preconditions', () => {
  it('stuck production pattern: pending_payment + null payment_status is payable', () => {
    assert.equal(
      isOrderPayableForIyzicoCapture({
        status: 'pending_payment',
        payment_status: null,
      }),
      true
    );
  });
});