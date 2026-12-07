/** quantity_label + name; etiket zaten tam başlıksa tekrar etme */
export function campaignPackageTitle(quantityLabel: string, name: string): string {
  const q = quantityLabel.trim();
  const n = name.trim();
  if (!n) return q;
  if (!q) return n;
  const ql = q.toLocaleLowerCase('tr-TR');
  const nl = n.toLocaleLowerCase('tr-TR');
  if (ql.startsWith(nl) || nl.startsWith(ql)) {
    return q.length >= n.length ? q : n;
  }
  const significant = nl.split(/\s+/).filter((w) => w.length > 3);
  if (significant.length > 0 && significant.every((w) => ql.includes(w))) {
    return q;
  }
  return `${q} ${n}`;
}

export function formatCampaignPackagePrice(price: number): string {
  return price.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}