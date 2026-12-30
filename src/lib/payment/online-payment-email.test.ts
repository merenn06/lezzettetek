import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { validateOnlinePaymentEmail } from './online-payment-email';

describe('online ödeme e-posta kuralı', () => {
  it('geçerli adresi kırpıp kabul eder', () => {
    for (const email of ['ad@ornek.com', ' ad.soyad+1@mail.ornek.com.tr ', 'A_B-c@x-y.co']) {
      assert.deepEqual(validateOnlinePaymentEmail(email), { ok: true, email: email.trim() });
    }
  });

  it('eksik adreste zorunlu uyarısı verir', () => {
    for (const email of ['', '   ', null, undefined]) {
      const result = validateOnlinePaymentEmail(email);
      assert.ok(!result.ok && result.error.includes('girmeniz gerekir'));
    }
  });

  it('hatalı ve sahte adresleri reddeder', () => {
    for (const email of [
      'f1166c79-0000-4000-8000-000000000000@temp.local',
      'ayşe@gmail.com',
      'ad soyad@gmail.com',
      'ad@gmail',
      'ad@gmail..com',
      '.ad@gmail.com',
      'ad.@gmail.com',
      'ad@@gmail.com',
      'ad@-gmail.com',
      'gmail.com',
    ]) {
      assert.equal(validateOnlinePaymentEmail(email).ok, false, email);
    }
  });
});
