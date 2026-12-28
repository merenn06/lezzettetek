import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import nodemailer from 'nodemailer';
import { buildOrderConfirmationEmail } from './templates/order-confirmation';
import { buildOrderStatusEmail } from './templates/order-status';
import { buildYurticiTrackingUrl } from './yurtici-tracking';
import type { OrderEmailContext } from './order-mail-types';

const baseCtx: OrderEmailContext = {
  orderId: 'ord-test-1',
  createdAt: '2026-04-05T12:00:00.000Z',
  customerName: 'Test Müşteri',
  customerEmail: 'buyer@example.test',
  phone: '05551234567',
  addressBlock: 'Adres satırı\nİlçe / İl',
  paymentMethodLabel: 'Kredi / banka kartı (iyzico)',
  financialSummary: {
    productSubtotal: 1990,
    couponDiscount: 0,
    basketDiscount: 0,
    onlinePaymentDiscount: 59.7,
    shippingFee: 0,
    grandTotal: 1930.3,
    showShippingRow: true,
  },
  lineItems: [
    { title: 'Enginar 650g', quantity: 2, unitPrice: 995 },
    {
      title: 'Kendi kutunu oluştur — 6\'lı kutu',
      quantity: 1,
      unitPrice: 500,
      detailLines: ['2 × Zeytinyağlı Enginar (120.00 ₺)'],
    },
  ],
  whatsAppUrl: 'https://wa.me/905532350634?text=test',
  siteUrl: 'https://lezzettetek.com',
  showHavaleBankBlock: false,
};

describe('order email templates', () => {
  it('confirmation includes brand colors, totals and ücretsiz kargo', () => {
    const mail = buildOrderConfirmationEmail(baseCtx);
    assert.match(mail.html, /35452E/);
    assert.match(mail.html, /Ücretsiz Kargo/);
    assert.match(mail.html, /Online ödeme indirimi/);
    assert.match(mail.text, /ord-test-1/);
  });

  it('havale block only when env complete', () => {
    const prev = {
      n: process.env.HAVALE_BANK_NAME,
      h: process.env.HAVALE_ACCOUNT_HOLDER,
      i: process.env.HAVALE_IBAN,
    };
    delete process.env.HAVALE_BANK_NAME;
    const without = buildOrderConfirmationEmail({
      ...baseCtx,
      showHavaleBankBlock: true,
      paymentMethodLabel: 'Havale / EFT',
    });
    assert.doesNotMatch(without.html, /Havale \/ EFT bilgileri/);

    process.env.HAVALE_BANK_NAME = 'Test Bank';
    process.env.HAVALE_ACCOUNT_HOLDER = 'Tek Lezzet';
    process.env.HAVALE_IBAN = 'TR00 0000 0000 0000 0000 0000 00';
    const withBank = buildOrderConfirmationEmail({
      ...baseCtx,
      showHavaleBankBlock: true,
    });
    assert.match(withBank.html, /Havale \/ EFT bilgileri/);
    assert.match(withBank.html, /TR00/);

    if (prev.n) process.env.HAVALE_BANK_NAME = prev.n;
    else delete process.env.HAVALE_BANK_NAME;
    if (prev.h) process.env.HAVALE_ACCOUNT_HOLDER = prev.h;
    else delete process.env.HAVALE_ACCOUNT_HOLDER;
    if (prev.i) process.env.HAVALE_IBAN = prev.i;
    else delete process.env.HAVALE_IBAN;
  });

  it('shipping status includes Yurtiçi tracking url', () => {
    const tracking = '1234567890';
    const mail = buildOrderStatusEmail({
      customerName: 'A',
      orderId: 'x',
      status: 'kargoya_verildi',
      whatsAppUrl: 'https://wa.me/1',
      siteUrl: 'https://lezzettetek.com',
      trackingNumber: tracking,
    });
    const url = buildYurticiTrackingUrl(tracking);
    assert.match(mail.html, new RegExp(tracking));
    assert.ok(mail.text.includes(url));
  });
});

describe('mock SMTP transport', () => {
  it('jsonTransport accepts send without throwing', async () => {
    const transport = nodemailer.createTransport({ jsonTransport: true });
    const result = await transport.sendMail({
      from: 'test@lezzettetek.com',
      to: 'buyer@example.test',
      subject: 'test',
      text: 'ok',
    });
    assert.ok(result.messageId || result.message);
  });
});