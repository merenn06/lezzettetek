/** Mağaza genelinde kullanılan online ödeme avantaj metni */
export function formatOnlinePaymentAdvantageLine(
  percent: number,
  maxAmount: number | null
): string {
  const pct =
    Number.isInteger(percent) || percent % 1 === 0
      ? String(Math.round(percent))
      : percent.toLocaleString('tr-TR', { maximumFractionDigits: 1 });

  if (maxAmount === null) {
    return `Online Ödemeye Özel %${pct} İndirim!`;
  }

  const maxLabel = maxAmount.toLocaleString('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
  return `Online ödemede %${pct} avantaj, ${maxLabel} TL'ye varan indirim.`;
}

/** Sepet / ödeme vurgusu için kısa satır */
export function formatOnlinePaymentDiscountHighlight(percent: number): string {
  const pct =
    Number.isInteger(percent) || percent % 1 === 0
      ? String(Math.round(percent))
      : percent.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  return `Online ödemede %${pct} indirim`;
}