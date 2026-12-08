import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { authorizeIyzicoPaymentInitialize } from './order-payment-access';
import {
  createOrderPaymentAccessToken,
  verifyOrderPaymentAccessToken,
} from '../orders/order-access-token';

const order = {
  id: '11111111-1111-4111-8111-111111111111',
  created_at: '2026-01-01T12:00:00.000Z',
  payment_method: 'iyzico' as const,
  status: 'pending_payment',
  user_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
};

describe('order payment access', () => {
  it('creates and verifies payment access token', () => {
    const token = createOrderPaymentAccessToken(order.id, order.created_at);
    assert.equal(verifyOrderPaymentAccessToken(order.id, order.created_at, token), true);
    assert.equal(verifyOrderPaymentAccessToken(order.id, order.created_at, 'bad'), false);
  });

  it('denies initialize without admin, token, or matching user_id', () => {
    const res = authorizeIyzicoPaymentInitialize({
      order,
      paymentAccessToken: null,
      admin: null,
      userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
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
      userId: null,
    });
    assert.equal(res.allowed, true);
    if (res.allowed) assert.equal(res.reason, 'payment_token');
  });

  it('allows logged-in customer when user_id matches order', () => {
    const res = authorizeIyzicoPaymentInitialize({
      order,
      paymentAccessToken: null,
      admin: null,
      userId: order.user_id,
    });
    assert.equal(res.allowed, true);
    if (res.allowed) assert.equal(res.reason, 'owner_user_id');
  });

  it('does not allow email-only ownership for guest order', () => {
    const guestOrder = { ...order, user_id: null };
    const res = authorizeIyzicoPaymentInitialize({
      order: guestOrder,
      paymentAccessToken: null,
      admin: null,
      userId: order.user_id,
    });
    assert.equal(res.allowed, false);
  });

  it('allows admin regardless of token', () => {
    const res = authorizeIyzicoPaymentInitialize({
      order,
      paymentAccessToken: null,
      admin: { userId: 'a', email: 'admin@x.com', role: 'admin' },
      userId: null,
    });
    assert.equal(res.allowed, true);
    if (res.allowed) assert.equal(res.reason, 'admin');
  });
});