/** Mağaza genelinde kullanılan online ödeme avantaj metni */
export function formatOnlinePaymentAdvantageLine(
  percent: number,
  maxAmount: number
): string {
  const pct =
    Number.isInteger(percent) || percent % 1 === 0
      ? String(Math.round(percent))
      : percent.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const maxLabel = maxAmount.toLocaleString('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return `Online ödemede %${pct} avantaj, ${maxLabel} TL'ye varan indirim.`;
}