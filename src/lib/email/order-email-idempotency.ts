import type { SupabaseClient } from '@supabase/supabase-js';

export type OrderEmailClaimField =
  | 'confirmation_email_sent_at'
  | 'shipping_email_sent_at'
  | 'admin_new_order_email_sent_at';

export type EmailClaimResult = 'claimed' | 'already_sent' | 'column_missing';

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === '42703' || error.code === 'PGRST204') return true;
  const msg = error.message ?? '';
  return /confirmation_email_sent_at|shipping_email_sent_at|admin_new_order_email_sent_at|column/.test(
    msg
  );
}

export async function claimOrderEmailSend(
  sb: SupabaseClient,
  orderId: string,
  field: OrderEmailClaimField
): Promise<EmailClaimResult> {
  const now = new Date().toISOString();
  const { data, error } = await sb
    .from('orders')
    .update({ [field]: now })
    .eq('id', orderId)
    .is(field, null)
    .select('id');

  if (error) {
    if (isMissingColumnError(error)) {
      console.warn('[order-email] idempotency column missing; send allowed once per request', {
        orderId,
        field,
      });
      return 'column_missing';
    }
    console.error('[order-email] claim failed', { orderId, field, error: error.message });
    return 'already_sent';
  }

  if (!data?.length) return 'already_sent';
  return 'claimed';
}

export async function releaseOrderEmailClaim(
  sb: SupabaseClient,
  orderId: string,
  field: OrderEmailClaimField
): Promise<void> {
  try {
    await sb.from('orders').update({ [field]: null }).eq('id', orderId);
  } catch {
    // non-fatal
  }
}