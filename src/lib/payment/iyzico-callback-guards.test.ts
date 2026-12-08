import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  validateIyzicoPaymentBinding,
  validateIyzicoPaymentDetailBinding,
} from './iyzico-callback-guards';
import { isOrderPayableForIyzicoCapture } from './iyzico-payable-order';

const ORDER = 'd1b28074-ca71-4fd9-9ab5-c114219b2475';
const TOKEN = 'checkout-token-abc';

describe('validateIyzicoPaymentBinding', () => {
  it('conversationId eşleşince geçer', () => {
    const res = validateIyzicoPaymentBinding({
      orderId: ORDER,
      callbackToken: TOKEN,
      storedPaymentToken: null,
      retrieve: { conversationId: ORDER },
    });
    assert.equal(res.ok, true);
  });

  it('conversationId boş + kayıtlı token eşleşince geçer', () => {
    const res = validateIyzicoPaymentBinding({
      orderId: ORDER,
      callbackToken: TOKEN,
      storedPaymentToken: TOKEN,
      retrieve: { conversationId: '' },
    });
    assert.equal(res.ok, true);
  });

  it('conversationId boş + basketId eşleşince geçer', () => {
    const res = validateIyzicoPaymentBinding({
      orderId: ORDER,
      callbackToken: TOKEN,
      storedPaymentToken: null,
      retrieve: { basketId: ORDER },
    });
    assert.equal(res.ok, true);
  });

  it('conversationId boş + paymentConversationId eşleşince geçer', () => {
    const res = validateIyzicoPaymentBinding({
      orderId: ORDER,
      callbackToken: TOKEN,
      storedPaymentToken: null,
      retrieve: { paymentConversationId: ORDER },
    });
    assert.equal(res.ok, true);
  });

  it('yanlış kayıtlı token reddedilir', () => {
    const res = validateIyzicoPaymentBinding({
      orderId: ORDER,
      callbackToken: TOKEN,
      storedPaymentToken: 'other-token',
      retrieve: { conversationId: ORDER },
    });
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.code, 'token_mismatch');
  });

  it('conversationId uyuşmazlığı reddedilir (yalnızca uyarı değil)', () => {
    const res = validateIyzicoPaymentBinding({
      orderId: ORDER,
      callbackToken: TOKEN,
      storedPaymentToken: TOKEN,
      retrieve: { conversationId: 'başka-sipariş' },
    });
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.code, 'conversation_id_mismatch');
  });

  it('conversationId boş ve bağlayıcı alan yok → reddedilir', () => {
    const res = validateIyzicoPaymentBinding({
      orderId: ORDER,
      callbackToken: TOKEN,
      storedPaymentToken: null,
      retrieve: {},
    });
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.code, 'missing_order_binding');
  });
});

describe('validateIyzicoPaymentDetailBinding', () => {
  it('paymentConversationId ile sipariş eşleşir', () => {
    const res = validateIyzicoPaymentDetailBinding({
      orderId: ORDER,
      detail: { paymentConversationId: ORDER },
    });
    assert.equal(res.ok, true);
  });

  it('farklı sipariş basketId reddedilir', () => {
    const res = validateIyzicoPaymentDetailBinding({
      orderId: ORDER,
      detail: { basketId: 'other-order' },
    });
    assert.equal(res.ok, false);
  });
});

describe('payable state with awaiting_payment', () => {
  it('pending_payment + awaiting_payment → payable', () => {
    assert.equal(
      isOrderPayableForIyzicoCapture({
        status: 'pending_payment',
        payment_status: 'awaiting_payment',
      }),
      true
    );
  });

  it('null payment_status hâlâ payable (geriye dönük)', () => {
    assert.equal(
      isOrderPayableForIyzicoCapture({
        status: 'pending_payment',
        payment_status: null,
      }),
      true
    );
  });
});