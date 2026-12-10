import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { isMissingOrderSourceAttributionRelationError } from "@/lib/attribution/postgrest-errors";

const ORIGINAL = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL };
});

describe("fetchAdminOrdersPage guards", () => {
  it("PostgREST ilişki hatası tablo yok sayılır", () => {
    assert.equal(
      isMissingOrderSourceAttributionRelationError({
        code: "PGRST200",
        message: "Could not find a relationship between orders and order_source_attribution",
      }),
      true
    );
  });

  it("feature flag kapalıyken admin read false", async () => {
    delete process.env.ORDER_SOURCE_ATTRIBUTION_ENABLED;
    const { isOrderSourceAttributionAdminReadEnabled } = await import(
      "@/lib/attribution/feature-flag"
    );
    assert.equal(isOrderSourceAttributionAdminReadEnabled(), false);
  });
});