export const EMAIL_BRAND = {
  olive: '#35452E',
  cream: '#F7F3E8',
  white: '#FFFFFF',
  muted: '#5C6358',
  border: '#E8E2D8',
} as const;

export function resolvePublicSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    'https://lezzettetek.com';
  return raw.replace(/\/$/, '');
}

export function resolveEmailLogoUrl(): string {
  return `${resolvePublicSiteUrl()}/ana-sayfa-logo.webp`;
}