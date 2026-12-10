import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { scrubClickIdsFromRow, shouldScrubClickIdsFromRow } from "./click-id-retention";

describe("click ID retention cleanup", () => {
  it("süresi dolunca scrub gerekir", () => {
    const past = new Date(Date.now() - 1_000).toISOString();
    assert.equal(
      shouldScrubClickIdsFromRow({ click_ids_expire_at: past, ft_gclid: "x" }),
      true
    );
  });

  it("süre dolmamışsa scrub yapılmaz", () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    assert.equal(
      shouldScrubClickIdsFromRow({ click_ids_expire_at: future, lnd_fbclid: "y" }),
      false
    );
  });

  it("scrub kanal alanına dokunmaz", () => {
    const row = scrubClickIdsFromRow({
      ft_gclid: "g",
      lnd_campaign_id: "24606273318",
      lnd_channel: "google_ads",
    });
    assert.equal(row.ft_gclid, null);
    assert.equal(row.lnd_campaign_id, "24606273318");
    assert.equal(row.lnd_channel, "google_ads");
  });
});