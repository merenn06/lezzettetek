/**
 * Havale / EFT bilgileri yalnızca ortam değişkenlerinden okunur.
 * Canlıda doğrulanmış banka bilgisi env ile tanımlanmalıdır; kod içinde IBAN üretilmez.
 */
export type HavaleBankDetails = {
  bankName: string;
  accountHolder: string;
  iban: string;
  note?: string;
};

export function resolveHavaleBankDetails(): HavaleBankDetails | null {
  const bankName = process.env.HAVALE_BANK_NAME?.trim();
  const accountHolder = process.env.HAVALE_ACCOUNT_HOLDER?.trim();
  const iban = process.env.HAVALE_IBAN?.trim();
  if (!bankName || !accountHolder || !iban) return null;
  return {
    bankName,
    accountHolder,
    iban,
    note: process.env.HAVALE_PAYMENT_NOTE?.trim() || undefined,
  };
}

export function formatHavaleBankPlain(details: HavaleBankDetails): string[] {
  const lines = [
    `Banka: ${details.bankName}`,
    `Hesap sahibi: ${details.accountHolder}`,
    `IBAN: ${details.iban}`,
  ];
  if (details.note) lines.push(details.note);
  return lines;
}

export function formatHavaleBankHtml(details: HavaleBankDetails): string {
  const note = details.note
    ? `<p style="margin: 8px 0 0; font-size: 13px; color: #5C6358;">${escapeHtml(details.note)}</p>`
    : '';
  return `
    <p style="margin: 0 0 6px;"><strong>Banka:</strong> ${escapeHtml(details.bankName)}</p>
    <p style="margin: 0 0 6px;"><strong>Hesap sahibi:</strong> ${escapeHtml(details.accountHolder)}</p>
    <p style="margin: 0;"><strong>IBAN:</strong> ${escapeHtml(details.iban)}</p>
    ${note}
  `;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}