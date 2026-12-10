import assert from "node:assert/strict";
import { describe, it, afterEach } from "node:test";
import {
  buildOrderSourceAttributionRow,
  buildOrderSourcePersistFailedRow,
} from "./capture-order-source-attribution";

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("buildOrderSourceAttributionRow", () => {
  it("consent reddi → consent_denied, kanal unknown", () => {
    const row = buildOrderSourceAttributionRow("00000000-0000-0000-0000-000000000001", null, false);
    assert.equal(row.record_status, "consent_denied");
    assert.equal(row.channel_primary, "unknown");
    assert.equal(row.consent_granted, false);
  });

  it("persist_failed satırı kanal unknown", () => {
    const row = buildOrderSourcePersistFailedRow("00000000-0000-0000-0000-000000000003", true);
    assert.equal(row.record_status, "persist_failed");
    assert.equal(row.channel_primary, "unknown");
  });

  it("sunucu bundle ile last non-direct korunur", () => {
    const row = buildOrderSourceAttributionRow(
      "00000000-0000-0000-0000-000000000002",
      {
        version: 1,
        first_touch: {
          channel: "direct",
          observed_at: "2026-01-01T00:00:00.000Z",
        },
        last_non_direct: {
          channel: "meta_ads",
          observed_at: "2026-01-02T00:00:00.000Z",
          utm_source: "facebook",
          utm_medium: "paid_social",
          campaign_id: "cmp-1",
          adset_id: "adset-1",
          ad_id: "ad-1",
        },
      },
      true
    );
    assert.equal(row.channel_primary, "meta_ads");
    assert.equal(row.record_status, "saved");
    assert.equal(row.lnd_campaign_id, "cmp-1");
    assert.equal(row.ft_channel, "direct");
  });
});