import { supabase } from "@/lib/supabaseClient";
import type { OrderSourceAttributionRowInput } from "./capture-order-source-attribution";
import { isOrderSourceAttributionAdminReadEnabled } from "./feature-flag";
import { isMissingOrderSourceAttributionRelationError } from "./postgrest-errors";

export type SaveOrderSourceAttributionResult = {
  ok: boolean;
  skipped?: boolean;
};

/**
 * Tek deneme, idempotent insert. Sipariş akışını bekletmez (hafif DB yazımı).
 */
export async function saveOrderSourceAttribution(
  row: OrderSourceAttributionRowInput
): Promise<SaveOrderSourceAttributionResult> {
  if (!supabase) {
    return { ok: false };
  }

  try {
    const { error } = await supabase.from("order_source_attribution").insert(row);
    if (!error) {
      return { ok: true };
    }
    if (error.code === "23505") {
      return { ok: true, skipped: true };
    }
    console.warn(
      JSON.stringify({
        scope: "order-source-attribution",
        event: "persist_failed",
        orderId: row.order_id,
        code: error.code,
      })
    );
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

export async function saveOrderSourcePersistFailedRow(
  row: OrderSourceAttributionRowInput
): Promise<SaveOrderSourceAttributionResult> {
  return saveOrderSourceAttribution({
    ...row,
    record_status: "persist_failed",
    channel_primary: "unknown",
    click_ids_expire_at: null,
  });
}

export type OrderSourceAttributionAdminRow = Record<string, unknown>;

export async function fetchOrderSourceAttributionForAdmin(
  orderId: string
): Promise<OrderSourceAttributionAdminRow | null> {
  if (!supabase || !isOrderSourceAttributionAdminReadEnabled()) return null;
  const { data, error } = await supabase
    .from("order_source_attribution")
    .select(
      `
      order_id,
      consent_granted,
      record_status,
      channel_primary,
      classification_version,
      captured_at,
      click_ids_expire_at,
      ft_channel,
      ft_observed_at,
      ft_referrer_host,
      ft_landing_path,
      ft_utm_source,
      ft_utm_medium,
      ft_utm_campaign,
      ft_utm_content,
      ft_utm_term,
      ft_utm_id,
      ft_campaign_id,
      ft_campaign_name,
      ft_adset_id,
      ft_adset_name,
      ft_adgroup_id,
      ft_ad_id,
      ft_ad_name,
      ft_assetgroup_id,
      ft_placement,
      ft_site_source_name,
      ft_network,
      ft_device,
      lnd_channel,
      lnd_observed_at,
      lnd_referrer_host,
      lnd_landing_path,
      lnd_utm_source,
      lnd_utm_medium,
      lnd_utm_campaign,
      lnd_utm_content,
      lnd_utm_term,
      lnd_utm_id,
      lnd_campaign_id,
      lnd_campaign_name,
      lnd_adset_id,
      lnd_adset_name,
      lnd_adgroup_id,
      lnd_ad_id,
      lnd_ad_name,
      lnd_assetgroup_id,
      lnd_placement,
      lnd_site_source_name,
      lnd_network,
      lnd_device
    `
    )
    .eq("order_id", orderId)
    .maybeSingle();

  if (error) {
    if (isMissingOrderSourceAttributionRelationError(error)) return null;
    return null;
  }
  if (!data) return null;
  return data as OrderSourceAttributionAdminRow;
}