export type MetaAttributionLogEvent =
  | "attribution_save_failed"
  | "attribution_save_retry"
  | "purchase_capi_skipped";

export type MetaAttributionLogPayload = {
  event: MetaAttributionLogEvent;
  orderId?: string;
  reason?: string;
  attempt?: number;
  timedOut?: boolean;
  claimState?: string;
};

/** Kişisel veri içermez — yalnızca teşhis alanları. */
export function logMetaAttributionTelemetry(payload: MetaAttributionLogPayload): void {
  const { event, ...rest } = payload;
  const line = { scope: "meta-attribution", event, ...rest };
  if (event === "attribution_save_failed") {
    console.warn(JSON.stringify(line));
    return;
  }
  if (event === "purchase_capi_skipped") {
    console.warn(JSON.stringify(line));
    return;
  }
  console.info(JSON.stringify(line));
}