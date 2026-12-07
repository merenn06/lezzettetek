export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
};

export type SmtpConfigCheck = {
  ok: boolean;
  missing: string[];
  port: number | null;
  secure: boolean | null;
  hostSet: boolean;
  fromSet: boolean;
};

/** 465 → implicit TLS; 587 → STARTTLS (secure: false). SMTP_SECURE overrides when set. */
export function resolveSmtpSecure(port: number, smtpSecureEnv: string | undefined): boolean {
  if (smtpSecureEnv === 'true') return true;
  if (smtpSecureEnv === 'false') return false;
  if (port === 465) return true;
  if (port === 587) return false;
  return port === 465;
}

export function checkSmtpEnv(): SmtpConfigCheck {
  const missing: string[] = [];
  if (!process.env.SMTP_HOST?.trim()) missing.push('SMTP_HOST');
  if (!process.env.SMTP_PORT?.trim()) missing.push('SMTP_PORT');
  if (!process.env.SMTP_USER?.trim()) missing.push('SMTP_USER');
  if (!process.env.SMTP_PASS?.trim()) missing.push('SMTP_PASS');
  const mailFrom = (process.env.MAIL_FROM || process.env.SMTP_FROM || '').trim();
  if (!mailFrom) missing.push('MAIL_FROM');

  const portRaw = process.env.SMTP_PORT?.trim();
  const port = portRaw ? parseInt(portRaw, 10) : null;
  const secure =
    port && Number.isFinite(port)
      ? resolveSmtpSecure(port, process.env.SMTP_SECURE)
      : null;

  return {
    ok: missing.length === 0 && port !== null && Number.isFinite(port),
    missing,
    port: port && Number.isFinite(port) ? port : null,
    secure,
    hostSet: Boolean(process.env.SMTP_HOST?.trim()),
    fromSet: Boolean(mailFrom),
  };
}

export function resolveSmtpConfig(): SmtpConfig | null {
  const check = checkSmtpEnv();
  if (!check.ok || check.port === null || check.secure === null) return null;

  return {
    host: process.env.SMTP_HOST!.trim(),
    port: check.port,
    secure: check.secure,
    user: process.env.SMTP_USER!.trim(),
    pass: process.env.SMTP_PASS!,
    from: (process.env.MAIL_FROM || process.env.SMTP_FROM)!.trim(),
  };
}

/** Safe log line for diagnostics (no secrets). */
export function smtpConfigLogLine(): string {
  const c = checkSmtpEnv();
  return `[smtp] configured=${c.ok} host=${c.hostSet} port=${c.port ?? 'n/a'} secure=${c.secure} from=${c.fromSet} missing=${c.missing.join(',') || 'none'}`;
}