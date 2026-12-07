/** İşletme sipariş bildirimi alıcıları (virgülle ayrılabilir). */
export function getOrderAdminNotifyEmails(): string[] {
  const orderNotify = process.env.ORDER_NOTIFY_EMAIL || '';
  const adminEmail = process.env.ADMIN_EMAIL || '';
  const all = [orderNotify, adminEmail]
    .filter(Boolean)
    .flatMap((val) => val.split(','))
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return Array.from(new Set(all));
}