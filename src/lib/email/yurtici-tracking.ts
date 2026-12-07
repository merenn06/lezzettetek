/** Yurtiçi Kargo müşteri takip sayfası (ORDER_SEQ / barkod). */
export function buildYurticiTrackingUrl(trackingNumber: string): string {
  const code = trackingNumber.trim();
  return `https://www.yurticikargo.com/tr/online-servisler/gonderi-sorgula?code=${encodeURIComponent(code)}`;
}