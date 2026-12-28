import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateJarMinimum } from '../cart/minimum-jars';
import { buildCartOrderTotals } from '../cart/use-cart-order-totals';
import { computeIyzicoCheckoutTotals } from '../payment/iyzico-order-total';
import { buildWhatsappCartMessage } from '../whatsapp/cart-message';
import { computeOrderTotals } from './order-totals';
import {
  FREE_SHIPPING_PROMO_END,
  FREE_SHIPPING_PROMO_TAG,
  freeShippingAnnouncement,
  freeShippingPromoMissingJarsMessage,
  freeShippingPromoRemainingMs,
  isFreeShippingPromoActive,
  resolveFreeShippingPromoCart,
  type FreeShippingPromoCartInput,
} from './free-shipping-promo';

type Line = FreeShippingPromoCartInput['lines'][number] & { price: number };

const DURING = new Date('2026-12-28T12:00:00+03:00');
const AFTER = new Date('2027-01-01T00:00:00+03:00');
const ONLINE = { percent: 3, maxAmount: null, minCartAmount: 0 };

const line = (name: string, slug: string, price: number, quantity = 1): Line => ({
  product: { name, slug },
  price,
  quantity,
});
const fresh20 = line('20 Adet Taze Enginar', 'urun-20-taze-enginar', 1195);
const salad4 = line('4 Adet Enginar Salatası', 'soslu-enginar', 1395);
const jar = (quantity: number) => line('Bezelye', 'urun-bezelye', 295, quantity);

function totalsFor(lines: Line[], promoActive: boolean) {
  const promo = resolveFreeShippingPromoCart({
    promoActive,
    lines,
  });
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const totals = (paymentMethod: 'iyzico' | 'kapida') =>
    computeOrderTotals({
      productSubtotal: subtotal,
      paymentMethod,
      isCod: paymentMethod === 'kapida',
      onlinePaymentDiscount: paymentMethod === 'iyzico' ? ONLINE : null,
      freeShippingPromo: promo.applies,
    });
  return { promo, online: totals('iyzico'), cod: totals('kapida') };
}

describe('yılbaşı kargo kampanyası', () => {
  it('kampanya kapalı olduğu için aktif dönmez', () => {
    assert.equal(FREE_SHIPPING_PROMO_END, '2026-12-31T23:59:59+03:00');
    assert.equal(isFreeShippingPromoActive(DURING), false);
    assert.equal(isFreeShippingPromoActive(new Date('2026-12-31T23:59:59.999+03:00')), false);
    assert.equal(isFreeShippingPromoActive(AFTER), false);
    assert.equal(freeShippingPromoRemainingMs(new Date('2026-12-31T23:59:00+03:00')), 0);
    assert.equal(freeShippingPromoRemainingMs(AFTER), 0);
  });

  it('kampanya kapalı olduğu için taze enginarda standart kargo işler', () => {
    const { online, cod } = totalsFor([fresh20], false);
    assert.equal(online.shippingFee, 200);
    assert.equal(online.total, 1359.15);
    assert.equal(cod.shippingFee, 200);
    assert.equal(cod.total, 1395);
  });

  it("4'lü salata tek başına", () => {
    assert.equal(totalsFor([salad4], true).cod.shippingFee, 0);
  });

  it('3 × 295 TL kavanoz', () => {
    const { online, cod } = totalsFor([jar(3)], true);
    assert.equal(cod.shippingFee, 0);
    assert.equal(cod.total, 885);
    assert.equal(online.total, 858.45);
  });

  it('1–2 kavanozda kampanya uygulanmaz, minimum kavanoz kuralı aynı kalır', () => {
    const two = totalsFor([jar(2)], true);
    assert.equal(two.promo.applies, false);
    assert.equal(two.cod.shippingFee, 200);
    assert.equal(
      freeShippingPromoMissingJarsMessage(two.promo.missingJars),
      '1 kavanoz daha ekleyin, kargo bedava olsun'
    );
    assert.equal(totalsFor([jar(1)], true).promo.missingJars, 2);
    assert.equal(evaluateJarMinimum([jar(2)]).allowed, true);
    assert.equal(evaluateJarMinimum([jar(3)]).allowed, true);
  });

  it('kampanya kapalıyken paket + tekli kavanoz 3.000 TL altıysa kargo öder', () => {
    const { cod } = totalsFor([fresh20, jar(1)], false);
    assert.equal(cod.shippingFee, 200);
    assert.equal(cod.total, 1690);
  });

  it('özel kutudaki kavanozlar sayılır', () => {
    const state = resolveFreeShippingPromoCart({
      promoActive: true,
      lines: [],
      boxes: [{ capacity: 3 }],
    });
    assert.equal(state.applies, true);
  });

  it('kampanya bitince 3.000 TL kuralı döner', () => {
    assert.equal(totalsFor([jar(3)], false).cod.shippingFee, 200);
    assert.equal(totalsFor([fresh20], false).cod.shippingFee, 200);
    assert.equal(totalsFor([jar(11)], false).cod.shippingFee, 0);
    assert.equal(freeShippingAnnouncement(false), '3.000 TL ve Üzeri Kargo Bedava!');
    assert.equal(
      freeShippingAnnouncement(true),
      "🎄 2027'ye ÖZEL: 31 ARALIK'A KADAR KARGO BEDAVA!"
    );
  });

  it('iyzico tutarı sipariş etiketinden hesaplanır', () => {
    const input = (notes: string | null) => ({
      productSubtotal: 1195,
      order: {
        payment_method: 'iyzico',
        online_payment_discount_percent: 3,
        online_payment_discount_amount: 35.85,
        notes,
      },
      onlineSettings: {
        isEnabled: true,
        discountPercent: 3,
        liveActivated: true,
        maxDiscountAmount: null,
        minCartAmount: 0,
      },
    });
    assert.equal(computeIyzicoCheckoutTotals(input(FREE_SHIPPING_PROMO_TAG)).total, 1159.15);
    assert.equal(computeIyzicoCheckoutTotals(input(null)).total, 1359.15);
  });

  it('sepet ve WhatsApp mesajı aynı kargoyu gösterir', () => {
    const { baseline, online } = buildCartOrderTotals(1195, ONLINE, null, true);
    assert.equal(baseline.total, 1195);
    assert.equal(online.total, 1159.15);
    const message = buildWhatsappCartMessage({
      items: [{ name: '20 Adet Taze Enginar', quantity: 1, unitPrice: 1195 }],
      customBoxes: [],
      freeShippingPromo: true,
    });
    assert.match(message, /Kargo: Ücretsiz/);
    assert.match(message, /Genel toplam: 1.195,00 TL/);
  });
});
