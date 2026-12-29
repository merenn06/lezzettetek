import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { computeOrderTotals } from '../shipping/order-totals';
import {
  assertRetailShippingNotDoubleCharged,
  buildOrderFinancialPlainText,
  buildOrderFinancialSummaryFromStoredOrder,
  buildOrderFinancialSummaryFromTotals,
  formatShippingFeeLabel,
  normalizeCustomerShippingFeeSnapshot,
} from './order-financial-summary';

const ONLINE_OFF = 0;

function totals(
  productSubtotal: number,
  paymentMethod: 'iyzico' | 'havale' | 'kapida',
  isCod = false
) {
  return computeOrderTotals({
    productSubtotal,
    paymentMethod,
    isCod,
    onlinePaymentDiscountPercent: ONLINE_OFF,
  });
}

describe('shipping_fee snapshot (0 / 200)', () => {
  it('200 TL kargolu yeni sipariş', () => {
    const t = totals(325, 'havale');
    assert.equal(t.shippingFee, 200);
    const summary = buildOrderFinancialSummaryFromTotals(t, 325);
    assert.equal(summary.shippingFee, 200);
    assert.equal(summary.showShippingRow, true);
    assert.equal(summary.grandTotal, 525);
    normalizeCustomerShippingFeeSnapshot(t.shippingFee);
  });

  it('ücretsiz kargolu yeni sipariş', () => {
    const t = totals(3000, 'iyzico');
    assert.equal(t.shippingFee, 0);
    const summary = buildOrderFinancialSummaryFromTotals(t, 3000);
    assert.equal(summary.shippingFee, 0);
    assert.equal(formatShippingFeeLabel(0), 'Ücretsiz Kargo');
    assert.equal(summary.grandTotal, 3000);
  });
});

describe('geçmiş sipariş — shipping_fee NULL', () => {
  it('kargo satırı gösterilmez', () => {
    const summary = buildOrderFinancialSummaryFromStoredOrder(
      {
        total_price: 1500,
        discount_amount: 0,
        shipping_fee: null,
      },
      1400
    );
    assert.equal(summary.showShippingRow, false);
    assert.equal(summary.shippingFee, null);
    assert.doesNotMatch(
      buildOrderFinancialPlainText(summary).join('\n'),
      /Kargo:/
    );
  });
});

describe('ödeme yöntemleri — aynı müşteri kargosu', () => {
  const subtotal = 1500;
  const methods = [
    { m: 'iyzico' as const, cod: false },
    { m: 'havale' as const, cod: false },
    { m: 'kapida' as const, cod: true },
  ];

  for (const { m, cod } of methods) {
    it(`${m}: 200 TL kargo, toplam 1700`, () => {
      const t = totals(subtotal, m, cod);
      assert.equal(t.shippingFee, 200);
      assert.equal(t.total, m === 'kapida' ? 1775 : 1700);
    });
  }

  it('kapıda nakit vs kart aynı toplam (tahsilat tipi kargoyu değiştirmez)', () => {
    const card = totals(995, 'kapida', true);
    assert.equal(card.total, 1270);
    assert.equal(card.shippingFee, 200);
  });
});

describe('kargo çift eklenmez', () => {
  it('kupon/indirim yokken toplam = ürün + tek kargo', () => {
    for (const sub of [325, 995, 1500, 1990]) {
      const t = totals(sub, 'havale');
      assertRetailShippingNotDoubleCharged(t);
    }
  });
});

describe('e-posta / admin özeti tutarlılığı', () => {
  it('plain text satırları genel toplamı içerir', () => {
    const t = totals(325, 'havale');
    const summary = buildOrderFinancialSummaryFromTotals(t, 325);
    const lines = buildOrderFinancialPlainText(summary);
    assert.match(lines.join('\n'), /Genel toplam: 525\.00 ₺/);
    assert.match(lines.join('\n'), /Kargo:/);
  });

  it('stored summary grand total korunur', () => {
    const summary = buildOrderFinancialSummaryFromStoredOrder(
      {
        total_price: 1600,
        shipping_fee: 100,
        discount_amount: 0,
      },
      1500
    );
    assert.equal(summary.grandTotal, 1600);
    assert.equal(summary.shippingFee, 100);
  });
});