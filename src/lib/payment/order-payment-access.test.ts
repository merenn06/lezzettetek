import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  authorizeIyzicoPaymentInitialize,
  createOrderPaymentAccessToken,
  orderEmailMatchesUser,
  verifyOrderPaymentAccessToken,
} from './order-payment-access';

const order = {
  id: '11111111-1111-4111-8111-111111111111',
  created_at: '2026-01-01T12:00:00.000Z',
  payment_method: 'iyzico' as const,
  status: 'pending_payment',
  email: 'musteri@ornek.com',
  customer_email: null,
};

describe('order payment access', () => {
  it('creates and verifies payment access token', () => {
    const token = createOrderPaymentAccessToken(order.id, order.created_at);
    assert.equal(verifyOrderPaymentAccessToken(order.id, order.created_at, token), true);
    assert.equal(verifyOrderPaymentAccessToken(order.id, order.created_at, 'bad'), false);
  });

  it('denies initialize without admin, token, or matching email', () => {
    const res = authorizeIyzicoPaymentInitialize({
      order,
      paymentAccessToken: null,
      admin: null,
      userEmail: 'baska@ornek.com',
    });
    assert.equal(res.allowed, false);
    if (!res.allowed) {
      assert.equal(res.httpStatus, 403);
    }
  });

  it('allows guest checkout token', () => {
    const token = createOrderPaymentAccessToken(order.id, order.created_at);
    const res = authorizeIyzicoPaymentInitialize({
      order,
      paymentAccessToken: token,
      admin: null,
      userEmail: null,
    });
    assert.equal(res.allowed, true);
    if (res.allowed) assert.equal(res.reason, 'payment_token');
  });

  it('allows logged-in customer when email matches order', () => {
    const res = authorizeIyzicoPaymentInitialize({
      order,
      paymentAccessToken: null,
      admin: null,
      userEmail: 'musteri@ornek.com',
    });
    assert.equal(res.allowed, true);
    if (res.allowed) assert.equal(res.reason, 'owner_email');
  });

  it('allows admin regardless of token', () => {
    const res = authorizeIyzicoPaymentInitialize({
      order,
      paymentAccessToken: null,
      admin: { userId: 'a', email: 'admin@x.com', role: 'admin' },
      userEmail: null,
    });
    assert.equal(res.allowed, true);
    if (res.allowed) assert.equal(res.reason, 'admin');
  });

  it('matches customer_email fallback', () => {
    assert.equal(
      orderEmailMatchesUser(
        { email: null, customer_email: 'A@Ornek.com' },
        'a@ornek.com'
      ),
      true
    );
  });
});