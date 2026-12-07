import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateRemainingAmount } from './cost-model';

describe('calculateRemainingAmount', () => {
  it('online vs cod shipping costs differ', () => {
    const base = {
      productTotal: 800,
      capacity: 6,
      targetNetTotal: 400,
    };
    const online = calculateRemainingAmount({ ...base, paymentKind: 'online' });
    const cod = calculateRemainingAmount({ ...base, paymentKind: 'cod' });
    assert.ok(online.remainingAmount > cod.remainingAmount);
  });

  it('warns when below target', () => {
    const r = calculateRemainingAmount({
      productTotal: 100,
      capacity: 3,
      paymentKind: 'online',
      targetNetTotal: 5000,
    });
    assert.equal(r.belowTarget, true);
  });
});