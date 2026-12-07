import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { resolveSmtpConfig, type SmtpConfig } from './config';

let cached: Transporter | null = null;
let cachedKey: string | null = null;

function configKey(config: SmtpConfig): string {
  return `${config.host}:${config.port}:${config.secure}:${config.user}:${config.from}`;
}

export function createSmtpTransporter(config: SmtpConfig): Transporter {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
    tls: {
      minVersion: 'TLSv1.2',
    },
  });
}

export function getSmtpTransporter(): Transporter | null {
  const config = resolveSmtpConfig();
  if (!config) return null;
  const key = configKey(config);
  if (cached && cachedKey === key) return cached;
  cached = createSmtpTransporter(config);
  cachedKey = key;
  return cached;
}

/** @internal test hook */
export function setSmtpTransporterForTests(transporter: Transporter | null): void {
  cached = transporter;
  cachedKey = transporter ? 'test' : null;
}

export function resetSmtpTransporterCache(): void {
  cached = null;
  cachedKey = null;
}