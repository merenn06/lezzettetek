import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { describe, it } from 'node:test';
import {
  createOrderPaymentAccessToken,
  createOrderViewAccessToken,
  ORDER_PAYMENT_ACCESS_TTL_SEC,
  ORDER_VIEW_ACCESS_TTL_SEC,
  verifyOrderPaymentAccessToken,
  verifyOrderViewAccessToken,
} from './order-access-token';
import { authorizeIyzicoPaymentInitialize } from '../payment/order-payment-access';

const orderId = '11111111-1111-4111-8111-111111111111';
const createdAt = '2026-01-01T12:00:00.000Z';
const now = Math.floor(new Date('2026-01-01T12:00:00.000Z').getTime() / 1000);

describe('order access tokens', () => {
  it('payment and view tokens differ and do not cross-authorize', () => {
    const payment = createOrderPaymentAccessToken(orderId, createdAt, now);
    const view = createOrderViewAccessToken(orderId, createdAt, now);
    assert.notEqual(payment, view);
    assert.equal(verifyOrderPaymentAccessToken(orderId, createdAt, payment, now), true);
    assert.equal(verifyOrderViewAccessToken(orderId, createdAt, view, now), true);
    assert.equal(verifyOrderPaymentAccessToken(orderId, createdAt, view, now), false);
    assert.equal(verifyOrderViewAccessToken(orderId, createdAt, payment, now), false);
  });

  it('expires after TTL', () => {
    const view = createOrderViewAccessToken(orderId, createdAt, now);
    const after = now + ORDER_VIEW_ACCESS_TTL_SEC + 1;
    assert.equal(verifyOrderViewAccessToken(orderId, createdAt, view, after), false);
  });

  it('payment token TTL window', () => {
    const payment = createOrderPaymentAccessToken(orderId, createdAt, now);
    const before = now + ORDER_PAYMENT_ACCESS_TTL_SEC;
    assert.equal(verifyOrderPaymentAccessToken(orderId, createdAt, payment, before), true);
    assert.equal(
      verifyOrderPaymentAccessToken(orderId, createdAt, payment, before + 1),
      false
    );
  });

  it('accepts legacy v1 payment token (pre-v2 deploy checkout tabs)', () => {
    const secret = process.env.ORDER_PAYMENT_ACCESS_SECRET?.trim() || 'dev-order-payment-access-secret';
    const legacy = createHmac('sha256', secret)
      .update(`${orderId}.${createdAt}`)
      .digest('base64url');
    assert.equal(verifyOrderPaymentAccessToken(orderId, createdAt, legacy, now), true);
  });

  it('view token does not authorize iyzico initialize', () => {
    const view = createOrderViewAccessToken(orderId, createdAt, now);
    const res = authorizeIyzicoPaymentInitialize({
      order: {
        id: orderId,
        created_at: createdAt,
        payment_method: 'iyzico',
        status: 'pending_payment',
        user_id: null,
      },
      paymentAccessToken: view,
      admin: null,
      userId: null,
    });
    assert.equal(res.allowed, false);
  });
});