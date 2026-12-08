import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import { isCustomerOrderAccessDisabled } from './customer-auth';
import { authorizeIyzicoPaymentInitialize } from '../payment/order-payment-access';
import { createOrderPaymentAccessToken } from '../orders/order-access-token';

const order = {
  id: '11111111-1111-4111-8111-111111111111',
  created_at: '2026-01-01T12:00:00.000Z',
  payment_method: 'iyzico' as const,
  status: 'pending_payment',
  user_id: null,
};

describe('customer order hotfix gates', () => {
  const prev = process.env.CUSTOMER_ORDERS_ACCESS_DISABLED;

  afterEach(() => {
    if (prev === undefined) delete process.env.CUSTOMER_ORDERS_ACCESS_DISABLED;
    else process.env.CUSTOMER_ORDERS_ACCESS_DISABLED = prev;
  });

  it('CUSTOMER_ORDERS_ACCESS_DISABLED=true disables account order access flag', () => {
    process.env.CUSTOMER_ORDERS_ACCESS_DISABLED = 'true';
    assert.equal(isCustomerOrderAccessDisabled(), true);
  });

  it('iyzico does not allow email-only owner (guest order)', () => {
    const res = authorizeIyzicoPaymentInitialize({
      order,
      paymentAccessToken: null,
      admin: null,
      userId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    });
    assert.equal(res.allowed, false);
  });

  it('iyzico allows payment-purpose token only', () => {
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
});