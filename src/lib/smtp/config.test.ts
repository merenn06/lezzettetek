import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveSmtpSecure } from './config';

describe('resolveSmtpSecure', () => {
  it('465 defaults to implicit TLS', () => {
    assert.equal(resolveSmtpSecure(465, undefined), true);
  });

  it('587 defaults to STARTTLS (secure false)', () => {
    assert.equal(resolveSmtpSecure(587, undefined), false);
  });

  it('SMTP_SECURE env overrides port heuristic', () => {
    assert.equal(resolveSmtpSecure(587, 'true'), true);
    assert.equal(resolveSmtpSecure(465, 'false'), false);
  });
});