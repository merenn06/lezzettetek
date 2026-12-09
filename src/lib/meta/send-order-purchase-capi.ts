import { sendMetaPurchaseCapi, type MetaPurchaseItemInput, type MetaPurchaseOrderInput } from "./purchase";
import type { OrderAttributionSnapshot } from "./order-attribution";
import { buildThankYouEventSourceUrl, sanitizeEventSourceUrl } from "./event-source-url";
import { shouldSendServerPurchaseCapi } from "./should-send-purchase-capi";
import {
  loadOrderAttribution,
  markPurchaseCapiSentSuccess,
  releasePurchaseCapiClaim,
  storedToCapiSnapshot,
  tryClaimPurchaseCapiSend,
} from "./order-attribution-db";
import { logMetaAttributionTelemetry } from "./meta-attribution-telemetry";
import type { MetaMeasurementDeliveryContext } from "./measurement-environment";

export type SendOrderPurchaseCapiParams = {
  order: MetaPurchaseOrderInput;
  items: MetaPurchaseItemInput[];
  /** Fallback when DB row missing (kapıda; kayıt başarısız). */
  snapshot: OrderAttributionSnapshot | null | undefined;
  /** iyzico callback: atomik claim zorunlu */
  requireDbClaim?: boolean;
  /** HTTP Host / x-forwarded-host — ölçüm allowlist için zorunlu (gateway arkası). */
  measurementRequestHost?: string | null;
};

function resolveEventSourceUrl(
  snapshot: OrderAttributionSnapshot,
  orderId: string
): string | undefined {
  const fromSnapshot = sanitizeEventSourceUrl(snapshot.eventSourceUrl, "/checkout");
  if (fromSnapshot) return fromSnapshot;
  return buildThankYouEventSourceUrl(orderId);
}

/**
 * Sends Purchase CAPI from DB snapshot (preferred) or fallback snapshot. Never throws.
 */
export async function sendOrderPurchaseCapi(
  params: SendOrderPurchaseCapiParams
): Promise<void> {
  const {
    order,
    items,
    snapshot: fallbackSnapshot,
    requireDbClaim = false,
    measurementRequestHost,
  } = params;
  const orderId = order.id;
  if (!orderId) return;

  let ownedClaimUntil: string | undefined;

  try {
    const stored = await loadOrderAttribution(orderId);
    const storedSnapshot = storedToCapiSnapshot(stored);
    const effectiveSnapshot = storedSnapshot ?? fallbackSnapshot ?? null;

    if (!shouldSendServerPurchaseCapi(effectiveSnapshot, { expiresAt: stored?.expiresAt })) {
      return;
    }

    const { state: claim, claimUntil } = await tryClaimPurchaseCapiSend(orderId);

    if (claim === "already_sent") {
      return;
    }

    if (claim === "consent_denied") {
      logMetaAttributionTelemetry({
        event: "purchase_capi_skipped",
        orderId,
        reason: "consent_denied",
        claimState: claim,
      });
      return;
    }

    if (claim === "expired") {
      logMetaAttributionTelemetry({
        event: "purchase_capi_skipped",
        orderId,
        reason: "expired",
        claimState: claim,
      });
      return;
    }

    if (claim === "locked") {
      logMetaAttributionTelemetry({
        event: "purchase_capi_skipped",
        orderId,
        reason: "locked",
        claimState: claim,
      });
      return;
    }

    if (claim === "no_row" && requireDbClaim) {
      logMetaAttributionTelemetry({
        event: "purchase_capi_skipped",
        orderId,
        reason: "no_row",
        claimState: claim,
      });
      return;
    }

    if (claim === "error" && requireDbClaim) {
      logMetaAttributionTelemetry({
        event: "purchase_capi_skipped",
        orderId,
        reason: "claim_error",
        claimState: claim,
      });
      return;
    }

    if (claim === "no_row" && !requireDbClaim && !effectiveSnapshot) {
      return;
    }

    if (claim === "claimed") {
      ownedClaimUntil = claimUntil;
    }

    const eventSourceUrl = resolveEventSourceUrl(effectiveSnapshot!, orderId);
    const deliveryContext: MetaMeasurementDeliveryContext = {
      requestHost: measurementRequestHost,
      eventSourceUrl,
    };
    const sent = await sendMetaPurchaseCapi(order, items, {
      eventSourceUrl,
      clientIpAddress: effectiveSnapshot!.clientIp,
      clientUserAgent: effectiveSnapshot!.clientUserAgent,
      fbc: effectiveSnapshot!.fbc,
      fbp: effectiveSnapshot!.fbp,
      deliveryContext,
    });

    if (sent) {
      await markPurchaseCapiSentSuccess(orderId, ownedClaimUntil);
    } else if (claim === "claimed") {
      await releasePurchaseCapiClaim(orderId, claimUntil);
    }
  } catch {
    console.warn("[meta-purchase] sendOrderPurchaseCapi failed", { orderId });
    try {
      await releasePurchaseCapiClaim(orderId, ownedClaimUntil);
    } catch {
      // ignore
    }
  }
}