import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canCreateShipment } from './canCreateShipment';
import type { Order } from '@/types/orders';

function baseOrder(overrides: Partial<Order>): Order {
  return {
    id: 'order-1',
    created_at: new Date().toISOString(),
    customer_name: 'Test',
    phone: '555',
    address: 'Adres',
    city: 'İzmir',
    district: 'Konak',
    payment_method: 'iyzico',
    status: 'pending_payment',
    payment_status: null,
    total_price: 1500,
    ...overrides,
  } as Order;
}

describe('canCreateShipment — ödeme yöntemi', () => {
  it('iyzico ödenmemiş siparişte kargo oluşturulamaz', () => {
    assert.equal(
      canCreateShipment(
        baseOrder({ status: 'pending_payment', payment_status: null })
      ),
      false
    );
  });

  it('iyzico ödemesi başarısız siparişte kargo oluşturulamaz', () => {
    assert.equal(
      canCreateShipment(
        baseOrder({ status: 'payment_failed', payment_status: 'failed' })
      ),
      false
    );
  });

  it('iyzico ödenmiş siparişte kargo oluşturulabilir', () => {
    assert.equal(
      canCreateShipment(
        baseOrder({ status: 'paid', payment_status: 'paid' })
      ),
      true
    );
  });

  it('havale ödenmemiş iken engellenir', () => {
    assert.equal(
      canCreateShipment(
        baseOrder({
          payment_method: 'havale',
          status: 'yeni',
          payment_status: null,
        })
      ),
      false
    );
  });

  it('kapıda ödeme awaiting_payment ile oluşturulabilir', () => {
    assert.equal(
      canCreateShipment(
        baseOrder({
          payment_method: 'kapida',
          status: 'yeni',
          payment_status: 'awaiting_payment',
        })
      ),
      true
    );
  });

  it('mükerrer kargo — takip no varsa engellenir', () => {
    assert.equal(
      canCreateShipment(
        baseOrder({
          status: 'paid',
          payment_status: 'paid',
          shipping_tracking_number: 'ABC123',
        })
      ),
      false
    );
  });
});