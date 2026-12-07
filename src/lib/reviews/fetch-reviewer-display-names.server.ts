import '@/lib/server/assert-server-only';
import { getSupabaseServiceRoleClient } from '@/lib/supabase/service-role-client';

/**
 * Yalnızca ilgili üründe yayımlanmış yorumu olan kullanıcıların gösterim adı.
 * service_role — profiles tablosu anon’a kapalı kalır.
 */
export async function fetchReviewerDisplayNamesForProduct(
  productId: string,
  reviewerUserIds: string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (!productId.trim() || reviewerUserIds.length === 0) {
    return result;
  }

  const sb = getSupabaseServiceRoleClient();
  if (!sb) {
    return result;
  }

  const uniqueIds = [...new Set(reviewerUserIds.filter(Boolean))];
  if (uniqueIds.length === 0) {
    return result;
  }

  const { data: reviewRows, error: reviewErr } = await sb
    .from('product_reviews')
    .select('user_id')
    .eq('product_id', productId)
    .in('user_id', uniqueIds);

  if (reviewErr || !reviewRows?.length) {
    return result;
  }

  const allowedUserIds = [
    ...new Set(reviewRows.map((r) => String(r.user_id)).filter(Boolean)),
  ];
  if (allowedUserIds.length === 0) {
    return result;
  }

  const { data: profiles, error: profileErr } = await sb
    .from('profiles')
    .select('id, full_name')
    .in('id', allowedUserIds);

  if (profileErr || !profiles) {
    return result;
  }

  for (const row of profiles) {
    const name = row.full_name ? String(row.full_name).trim() : '';
    if (name) {
      result.set(String(row.id), name);
    }
  }

  return result;
}