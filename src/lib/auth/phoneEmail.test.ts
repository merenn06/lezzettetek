import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isSyntheticPhoneAuthEmail, phoneToEmail } from './phoneEmail';

describe('phoneEmail', () => {
  it('marks phone alias as synthetic', () => {
    const email = phoneToEmail('+905321112233');
    assert.equal(isSyntheticPhoneAuthEmail(email), true);
    assert.equal(isSyntheticPhoneAuthEmail('musteri@ornek.com'), false);
  });
});