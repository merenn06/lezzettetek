/** Tek Lezzet WhatsApp destek hattı (ülke kodu dahil, + işareti yok). */
export const WHATSAPP_SUPPORT_NUMBER = '905532350634';

export const WHATSAPP_PRODUCT_LIST_MESSAGE =
  'Merhaba, Tek Lezzet ürünleriniz hakkında bilgi almak istiyorum.';

export const WHATSAPP_WHOLESALE_QUOTE_MESSAGE =
  'Merhaba, Tek Lezzet toptan satış için fiyat teklifi almak istiyorum. Firma adım: __ / Şehir: __ / Tahmini aylık alım: __.';

export type WhatsappClickSource =
  | 'product_list'
  | 'product_detail'
  | 'mini_cart'
  | 'cart'
  | 'checkout'
  | 'mobile_fab'
  | 'wholesale_contact_band'
  | 'wholesale_quote_modal'
  | 'wholesale_product_detail';

export function isWholesaleWhatsappClickSource(source: WhatsappClickSource): boolean {
  return source.startsWith('wholesale_');
}