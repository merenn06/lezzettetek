import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildWhatsappUrl, decodeWhatsappMessageFromUrl } from './build-whatsapp-url';
import {
  buildWhatsappCartMessage,
  buildWhatsappProductInquiryMessage,
} from './cart-message';
import { WHATSAPP_SUPPORT_NUMBER, WHATSAPP_PRODUCT_LIST_MESSAGE } from './constants';
import type { StoredCustomBox } from '../../types/custom-box';
import { COUPON_CODE } from '../coupons';

describe('buildWhatsappUrl encoding', () => {
  it('encodes Turkish characters and newlines', () => {
    const msg = 'Merhaba, ürün şöleni — ılık çorba\nSatır 2';
    const url = buildWhatsappUrl(msg);
    assert.ok(url.startsWith(`https://wa.me/${WHATSAPP_SUPPORT_NUMBER}?text=`));
    const decoded = decodeWhatsappMessageFromUrl(url);
    assert.equal(decoded, msg);
  });

  it('product list default message round-trips', () => {
    const url = buildWhatsappUrl(WHATSAPP_PRODUCT_LIST_MESSAGE);
    assert.equal(decodeWhatsappMessageFromUrl(url), WHATSAPP_PRODUCT_LIST_MESSAGE);
  });
});

describe('buildWhatsappCartMessage', () => {
  it('empty cart', () => {
    const text = buildWhatsappCartMessage({ items: [], customBoxes: [] });
    assert.match(text, /boş/i);
    assert.doesNotMatch(text, /Ad Soyad|telefon|e-posta/i);
  });

  it('single product under free shipping', () => {
    const text = buildWhatsappCartMessage({
      items: [{ name: 'Enginar Salatası', quantity: 1, unitPrice: 1295 }],
      customBoxes: [],
    });
    assert.match(text, /Enginar Salatası/);
    assert.match(text, /1.495,00 TL/);
    assert.match(text, /Kargo: 200,00 TL/);
    assert.doesNotMatch(text, /Online ödeme indirimi.*−/i);
  });

  it('multi product free shipping', () => {
    const text = buildWhatsappCartMessage({
      items: [
        { name: 'Ürün A', quantity: 2, unitPrice: 755 },
        { name: 'Ürün B', quantity: 1, unitPrice: 1490 },
      ],
      customBoxes: [],
    });
    assert.match(text, /Kargo: Ücretsiz/);
    assert.match(text, /3.000,00 TL/);
  });

  it('custom box included', () => {
    const box: StoredCustomBox = {
      id: 'b1',
      sizeId: 'jar_3',
      capacity: 3,
      label: '3 Kavanozluk Kutu',
      discountPercent: 5,
      lines: [
        {
          boxProductId: 'p1',
          displayName: 'Enginar',
          gramaj: '650 g',
          imageUrl: null,
          unitJarPrice: 189.9,
          quantity: 3,
        },
      ],
      subtotalBeforeDiscount: 569.7,
      discountAmount: 28.49,
      finalPrice: 541.21,
    };
    const text = buildWhatsappCartMessage({
      items: [],
      customBoxes: [box],
    });
    assert.match(text, /Özel kutu: 3 Kavanozluk Kutu/);
    assert.match(text, /Enginar/);
  });

  it('coupon reduces totals, no online discount in total', () => {
    const text = buildWhatsappCartMessage({
      items: [{ name: 'Test', quantity: 1, unitPrice: 2000 }],
      customBoxes: [],
      couponCode: COUPON_CODE,
      onlinePaymentSavingsHint: 57,
    });
    assert.match(text, /Kupon indirimi/);
    assert.match(text, /online kart/i);
    assert.doesNotMatch(text, /Online ödeme indirimi: −/);
  });

  it('Turkish characters in product names', () => {
    const text = buildWhatsappCartMessage({
      items: [{ name: 'Şölen Garnitür — İzmir', quantity: 1, unitPrice: 100 }],
      customBoxes: [],
    });
    const url = buildWhatsappUrl(text);
    assert.equal(decodeWhatsappMessageFromUrl(url), text);
  });
});

describe('buildWhatsappProductInquiryMessage', () => {
  it('includes product name and url', () => {
    const msg = buildWhatsappProductInquiryMessage(
      '4 Adet Enginar',
      'https://example.com/urunlerimiz/enginar'
    );
    assert.match(msg, /4 Adet Enginar/);
    assert.match(msg, /example\.com\/urunlerimiz\/enginar/);
  });
});