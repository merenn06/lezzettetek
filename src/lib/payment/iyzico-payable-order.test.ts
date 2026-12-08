import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isOrderPayableForIyzicoCapture } from './iyzico-payable-order';

describe('isOrderPayableForIyzicoCapture', () => {
  it('iyzico yeni sipariş: pending_payment + awaiting_payment → payable', () => {
    assert.equal(
      isOrderPayableForIyzicoCapture({
        status: 'pending_payment',
        payment_status: 'awaiting_payment',
      }),
      true
    );
  });

  it('iyzico eski kayıt: pending_payment + payment_status null → payable', () => {
    assert.equal(
      isOrderPayableForIyzicoCapture({
        status: 'pending_payment',
        payment_status: null,
      }),
      true
    );
  });

  it('zaten paid → not payable', () => {
    assert.equal(
      isOrderPayableForIyzicoCapture({
        status: 'paid',
        payment_status: 'paid',
      }),
      false
    );
    assert.equal(
      isOrderPayableForIyzicoCapture({
        status: 'pending_payment',
        payment_status: 'paid',
      }),
      false
    );
  });

  it('payment_failed retry → payable', () => {
    assert.equal(
      isOrderPayableForIyzicoCapture({
        status: 'payment_failed',
        payment_status: 'failed',
      }),
      true
    );
  });

  it('yeni/hazırlanıyor gibi perakende durumları → not payable', () => {
    assert.equal(
      isOrderPayableForIyzicoCapture({ status: 'yeni', payment_status: null }),
      false
    );
  });
});