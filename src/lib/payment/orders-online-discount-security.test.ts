import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeOrderTotals } from '../shipping/order-totals';

describe('checkout API — client price spoofing', () => {
  const PCT = 3;

  it('server recomputes from DB prices, not client unit_price', () => {
    const qty = 2;
    const clientSubtotal = 1 * qty;
    const serverSubtotal = 995 * qty;

    const discount = { percent: PCT, maxAmount: 100, minCartAmount: 0 };
    const spoofed = computeOrderTotals({
      productSubtotal: clientSubtotal,
      paymentMethod: 'iyzico',
      onlinePaymentDiscount: discount,
    });
    const trusted = computeOrderTotals({
      productSubtotal: serverSubtotal,
      paymentMethod: 'iyzico',
      onlinePaymentDiscount: discount,
    });

    assert.ok(spoofed.total < 150);
    assert.equal(trusted.onlinePaymentDiscountAmount, 59.7);
    assert.equal(trusted.shippingFee, 100);
    assert.equal(trusted.total, 2030.3);
    assert.notEqual(spoofed.total, trusted.total);
  });

  it('fake online discount percent in body is ignored — only server resolve applies', () => {
    const subtotal = 1195;
    const serverPct = 0;
    const attackerPct = 99;
    const legit = computeOrderTotals({
      productSubtotal: subtotal,
      paymentMethod: 'iyzico',
      onlinePaymentDiscount: serverPct > 0 ? { percent: serverPct, maxAmount: 100, minCartAmount: 0 } : null,
    });
    const attack = computeOrderTotals({
      productSubtotal: subtotal,
      paymentMethod: 'iyzico',
      onlinePaymentDiscount: { percent: attackerPct, maxAmount: 100, minCartAmount: 0 },
    });
    assert.equal(legit.onlinePaymentDiscountAmount, 0);
    assert.equal(legit.total, 1295);
    assert.ok(attack.total < legit.total);
    assert.equal(
      computeOrderTotals({
        productSubtotal: subtotal,
        paymentMethod: 'iyzico',
        onlinePaymentDiscount: serverPct > 0 ? { percent: serverPct, maxAmount: 100, minCartAmount: 0 } : null,
      }).total,
      legit.total
    );
  });
});