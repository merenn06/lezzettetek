import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import nodemailer from 'nodemailer';
import { sendMailSafe } from './send-mail-safe';

const envBackup: Record<string, string | undefined> = {};

describe('sendMailSafe', () => {
  beforeEach(() => {
    for (const k of [
      'SMTP_HOST',
      'SMTP_PORT',
      'SMTP_USER',
      'SMTP_PASS',
      'MAIL_FROM',
      'SMTP_SECURE',
    ]) {
      envBackup[k] = process.env[k];
    }
    process.env.SMTP_HOST = 'localhost';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'user';
    process.env.SMTP_PASS = 'pass';
    process.env.MAIL_FROM = 'Tek Lezzet <noreply@lezzettetek.com>';
    process.env.SMTP_SECURE = 'false';
  });

  afterEach(() => {
    for (const [k, v] of Object.entries(envBackup)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  it('returns CONFIG when env incomplete', async () => {
    delete process.env.SMTP_HOST;
    const res = await sendMailSafe({
      from: 'a@b.com',
      to: 'c@d.com',
      subject: 's',
      text: 't',
      html: '<p>t</p>',
    });
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.code, 'CONFIG');
  });

  it('succeeds with jsonTransport override', async () => {
    const transport = nodemailer.createTransport({ jsonTransport: true });
    const res = await sendMailSafe(
      {
        from: process.env.MAIL_FROM!,
        to: 'buyer@example.test',
        subject: 'Test',
        text: 'body',
        html: '<p>body</p>',
      },
      transport
    );
    assert.equal(res.ok, true);
  });
});