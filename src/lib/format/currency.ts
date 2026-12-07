/** Türkçe fiyat: 189,90 TL */
export function formatTurkishLira(amount: number): string {
  const formatted = amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} TL`;
}