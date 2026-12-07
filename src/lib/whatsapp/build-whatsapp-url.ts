import { WHATSAPP_SUPPORT_NUMBER } from './constants';

/**
 * WhatsApp wa.me bağlantısı. Metin UTF-8 → encodeURIComponent (Türkçe, satır sonu, özel karakter).
 */
export function buildWhatsappUrl(message: string, phone = WHATSAPP_SUPPORT_NUMBER): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${phone}?text=${encoded}`;
}

export function decodeWhatsappMessageFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const text = parsed.searchParams.get('text');
    return text != null ? decodeURIComponent(text) : null;
  } catch {
    return null;
  }
}