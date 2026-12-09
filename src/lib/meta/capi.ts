import { createHash } from "node:crypto";
import {
  getMetaApiVersion,
  getServerPixelId,
  isMetaCapiEnabled,
  META_GRAPH_API_BASE,
  type MetaEventName,
} from "./constants";
import { sanitizeMetaClientIp } from "./meta-client-ip";
import {
  normalizeMetaCity,
  normalizeMetaCountry,
  normalizeMetaEmail,
  normalizeMetaName,
  normalizeMetaPhone,
} from "./meta-customer-data-normalize";
import {
  evaluateServerMetaMeasurementDelivery,
  resolveMetaTestEventCodeForSend,
  type MetaMeasurementDeliveryContext,
} from "./measurement-environment";

/** Ensures this module is never bundled for the browser. */
function assertServerSide(): void {
  if (typeof window !== "undefined") {
    throw new Error("Meta CAPI helpers must only be used on the server.");
  }
}

export type MetaCapiUserDataInput = {
  email?: string | null;
  phone?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  country?: string | null;
  externalId?: string | null;
  clientIpAddress?: string | null;
  clientUserAgent?: string | null;
  fbc?: string | null;
  fbp?: string | null;
};

export type MetaCapiCustomData = {
  value?: number;
  currency?: string;
  content_ids?: string[];
  content_type?: string;
  contents?: Array<{ id: string; quantity?: number; item_price?: number }>;
  num_items?: number;
  order_id?: string;
  [key: string]: unknown;
};

export type SendMetaCapiEventInput = {
  eventName: MetaEventName;
  eventId: string;
  eventSourceUrl?: string;
  eventTime?: number;
  actionSource?: "website" | "email" | "app" | "phone_call" | "chat" | "physical_store" | "system_generated" | "other";
  userData?: MetaCapiUserDataInput;
  customData?: MetaCapiCustomData;
  deliveryContext?: MetaMeasurementDeliveryContext;
};

export type SendMetaCapiEventResult = {
  ok: boolean;
  skipped?: boolean;
  reason?: string;
  response?: unknown;
  error?: string;
};

function hashSha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function hashIfPresent(
  value: string | null | undefined,
  normalizer: (v: string) => string | null
): string[] | undefined {
  if (!value?.trim()) return undefined;
  const normalized = normalizer(value);
  if (!normalized) return undefined;
  return [hashSha256(normalized)];
}

/** Hashes user data per Meta CAPI requirements (SHA-256 after normalization). */
export function hashMetaUserData(input: MetaCapiUserDataInput): Record<string, string | string[]> {
  const hashed: Record<string, string | string[]> = {};

  const em = hashIfPresent(input.email, (v) => normalizeMetaEmail(v));
  if (em) hashed.em = em;

  const ph = hashIfPresent(input.phone, (v) => normalizeMetaPhone(v));
  if (ph) hashed.ph = ph;

  const fn = hashIfPresent(input.firstName, (v) => normalizeMetaName(v));
  if (fn) hashed.fn = fn;

  const ln = hashIfPresent(input.lastName, (v) => normalizeMetaName(v));
  if (ln) hashed.ln = ln;

  const ct = hashIfPresent(input.city, (v) => normalizeMetaCity(v));
  if (ct) hashed.ct = ct;

  const st = hashIfPresent(input.state, (v) => normalizeMetaName(v));
  if (st) hashed.st = st;

  const zp = hashIfPresent(input.zip, (v) => {
    const z = v.trim().toLowerCase().replace(/\s+/g, "");
    return z.length > 0 ? z : null;
  });
  if (zp) hashed.zp = zp;

  const country = hashIfPresent(input.country ?? "tr", (v) => normalizeMetaCountry(v));
  if (country) hashed.country = country;

  const externalId = hashIfPresent(input.externalId, (v) => {
    const id = v.trim().toLowerCase();
    return id.length > 0 ? id : null;
  });
  if (externalId) hashed.external_id = externalId;

  if (input.clientIpAddress?.trim()) {
    const ipResult = sanitizeMetaClientIp(input.clientIpAddress);
    if (ipResult.ok) {
      hashed.client_ip_address = ipResult.ip;
    } else {
      console.warn(
        JSON.stringify({
          scope: "meta-capi",
          event: "client_ip_omitted",
          reason: ipResult.reason,
        })
      );
    }
  }
  if (input.clientUserAgent?.trim()) {
    hashed.client_user_agent = input.clientUserAgent.trim();
  }
  if (input.fbc?.trim()) {
    hashed.fbc = input.fbc.trim();
  }
  if (input.fbp?.trim()) {
    hashed.fbp = input.fbp.trim();
  }

  return hashed;
}

/** Splits a full name into first/last for hashing. */
export function splitCustomerName(fullName: string | null | undefined): {
  firstName: string | null;
  lastName: string | null;
} {
  if (!fullName?.trim()) {
    return { firstName: null, lastName: null };
  }

  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) {
    return { firstName: parts[0], lastName: null };
  }

  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(" "),
  };
}

type MetaGraphEventsResponseSummary = {
  events_received?: number;
  messages?: unknown;
};

function summarizeMetaGraphEventsResponse(
  responseJson: unknown
): MetaGraphEventsResponseSummary {
  if (!responseJson || typeof responseJson !== "object") {
    return {};
  }
  const record = responseJson as Record<string, unknown>;
  const events_received =
    typeof record.events_received === "number" ? record.events_received : undefined;
  const messages = record.messages;
  return { events_received, messages };
}

function logMetaCapiSuccess(
  input: Pick<SendMetaCapiEventInput, "eventName" | "eventId">,
  httpStatus: number,
  summary: MetaGraphEventsResponseSummary
): void {
  console.info("[meta-capi] Event delivered to Meta", {
    eventName: input.eventName,
    eventId: input.eventId,
    httpStatus,
    events_received: summary.events_received,
    messages: summary.messages,
  });
}

function logMetaCapiFailure(
  input: Pick<SendMetaCapiEventInput, "eventName" | "eventId">,
  httpStatus: number | null,
  summary: MetaGraphEventsResponseSummary,
  error: string
): void {
  console.error("[meta-capi] Event delivery failed", {
    eventName: input.eventName,
    eventId: input.eventId,
    httpStatus,
    events_received: summary.events_received,
    messages: summary.messages,
    error,
  });
}

/**
 * Sends a single event to Meta Conversions API (server-side only).
 * Returns `{ ok: true, skipped: true }` when disabled via env.
 */
export async function sendMetaCapiEvent(
  input: SendMetaCapiEventInput
): Promise<SendMetaCapiEventResult> {
  assertServerSide();

  const delivery = evaluateServerMetaMeasurementDelivery({
    requestHost: input.deliveryContext?.requestHost,
    eventSourceUrl: input.eventSourceUrl ?? input.deliveryContext?.eventSourceUrl,
  });

  if (!delivery.allowed) {
    console.info(
      JSON.stringify({
        scope: "meta-capi",
        event: "delivery_blocked",
        reason: delivery.reason,
        eventName: input.eventName,
        eventId: input.eventId,
      })
    );
    return {
      ok: true,
      skipped: true,
      reason: delivery.reason ?? "measurement_blocked",
    };
  }

  if (!isMetaCapiEnabled()) {
    console.info("[meta-capi] Skipped (disabled or missing credentials)", {
      eventName: input.eventName,
      eventId: input.eventId,
    });
    return {
      ok: true,
      skipped: true,
      reason: "Meta CAPI disabled or missing credentials",
    };
  }

  const pixelId = getServerPixelId();
  const accessToken = process.env.META_CAPI_ACCESS_TOKEN?.trim();

  if (!pixelId || !accessToken) {
    console.error("[meta-capi] Event delivery failed", {
      eventName: input.eventName,
      eventId: input.eventId,
      httpStatus: null,
      error: "Missing META_PIXEL_ID or META_CAPI_ACCESS_TOKEN",
    });
    return {
      ok: false,
      error: "Missing META_PIXEL_ID or META_CAPI_ACCESS_TOKEN",
    };
  }

  const apiVersion = getMetaApiVersion();
  const url = `${META_GRAPH_API_BASE}/${apiVersion}/${pixelId}/events?access_token=${encodeURIComponent(accessToken)}`;

  const eventPayload: Record<string, unknown> = {
    event_name: input.eventName,
    event_time: input.eventTime ?? Math.floor(Date.now() / 1000),
    event_id: input.eventId,
    action_source: input.actionSource ?? "website",
    user_data: input.userData ? hashMetaUserData(input.userData) : {},
  };

  if (input.eventSourceUrl) {
    eventPayload.event_source_url = input.eventSourceUrl;
  }
  if (input.customData && Object.keys(input.customData).length > 0) {
    eventPayload.custom_data = input.customData;
  }

  const body: Record<string, unknown> = {
    data: [eventPayload],
  };

  const testEventCode = resolveMetaTestEventCodeForSend();
  if (testEventCode) {
    body.test_event_code = testEventCode;
  }

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const responseJson = await response.json().catch(() => null);

    const summary = summarizeMetaGraphEventsResponse(responseJson);

    if (!response.ok) {
      const error = `Meta CAPI request failed (${response.status})`;
      logMetaCapiFailure(input, response.status, summary, error);
      return {
        ok: false,
        error,
        response: responseJson,
      };
    }

    logMetaCapiSuccess(input, response.status, summary);

    return {
      ok: true,
      response: responseJson,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Meta CAPI error";
    logMetaCapiFailure(input, null, {}, message);
    return {
      ok: false,
      error: message,
    };
  }
}