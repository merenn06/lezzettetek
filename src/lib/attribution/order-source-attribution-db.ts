import { supabase } from "@/lib/supabaseClient";
import type { OrderSourceAttributionRowInput } from "./capture-order-source-attribution";
import { isOrderSourceAttributionAdminReadEnabled } from "./feature-flag";
import {
  isAbortError,
  outcomeFromInsertError,
  shouldSkipPersistFailedWhenRowExists,
  type OrderSourceInsertOutcome,
} from "./order-source-attribution-save-logic";
import { isMissingOrderSourceAttributionRelationError } from "./postgrest-errors";

export const ORDER_SOURCE_ATTRIBUTION_SAVE_TIMEOUT_MS = 800;

export type SaveOrderSourceAttributionResult = OrderSourceInsertOutcome;

type InsertResponse = { error: { code?: string; message?: string } | null };

async function insertOrderSourceAttributionRow(
  row: OrderSourceAttributionRowInput,
  abortSignal?: AbortSignal
): Promise<InsertResponse> {
  if (!supabase) {
    return { error: { code: "NO_CLIENT" } };
  }

  try {
    let query = supabase.from("order_source_attribution").insert(row);
    if (abortSignal) {
      query = query.abortSignal(abortSignal);
    }
    const { error } = await query;
    return { error };
  } catch (err) {
    if (abortSignal?.aborted || isAbortError(err, abortSignal?.aborted === true)) {
      throw err;
    }
    return { error: { code: "INSERT_THROW", message: String(err) } };
  }
}

/**
 * Tek deneme insert (timeout yok) — yalnızca persist_failed arka plan yolu.
 */
export async function saveOrderSourceAttribution(
  row: OrderSourceAttributionRowInput
): Promise<SaveOrderSourceAttributionResult> {
  try {
    const { error } = await insertOrderSourceAttributionRow(row);
    const outcome = outcomeFromInsertError(error);
    if (!outcome.ok && error) {
      console.warn(
        JSON.stringify({
          scope: "order-source-attribution",
          event: "persist_failed",
          orderId: row.order_id,
          code: error.code,
        })
      );
    }
    return outcome;
  } catch {
    return { ok: false };
  }
}

/**
 * Checkout ana yolu: 800 ms + AbortSignal; süre aşımında istek iptal edilir.
 */
export async function saveOrderSourceAttributionWithTimeout(
  row: OrderSourceAttributionRowInput,
  timeoutMs: number = ORDER_SOURCE_ATTRIBUTION_SAVE_TIMEOUT_MS
): Promise<SaveOrderSourceAttributionResult> {
  if (!supabase) {
    return { ok: false };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const { error } = await insertOrderSourceAttributionRow(row, controller.signal);
    return outcomeFromInsertError(error);
  } catch (err) {
    if (controller.signal.aborted || isAbortError(err, true)) {
      return { ok: false, timedOut: true };
    }
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Satır yoksa persist_failed ekler; mevcut kayıt (gecikmiş başarılı insert) asla ezilmez.
 */
export async function saveOrderSourcePersistFailedRowIfAbsent(
  row: OrderSourceAttributionRowInput
): Promise<SaveOrderSourceAttributionResult> {
  if (!supabase) {
    return { ok: false };
  }

  try {
    const { data: existing, error: readError } = await supabase
      .from("order_source_attribution")
      .select("record_status")
      .eq("order_id", row.order_id)
      .maybeSingle();

    if (readError) {
      if (isMissingOrderSourceAttributionRelationError(readError)) {
        return { ok: false };
      }
      return { ok: false };
    }

    if (shouldSkipPersistFailedWhenRowExists(existing)) {
      return { ok: true, skipped: true };
    }

    return saveOrderSourceAttribution({
      ...row,
      record_status: "persist_failed",
      channel_primary: "unknown",
      click_ids_expire_at: null,
    });
  } catch {
    return { ok: false };
  }
}

/** @deprecated saveOrderSourcePersistFailedRowIfAbsent kullanın */
export async function saveOrderSourcePersistFailedRow(
  row: OrderSourceAttributionRowInput
): Promise<SaveOrderSourceAttributionResult> {
  return saveOrderSourcePersistFailedRowIfAbsent(row);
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