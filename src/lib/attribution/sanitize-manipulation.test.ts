import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyMarketingTouch } from "./classify-channel";
import { sanitizeAttributionScalar } from "./sanitize";

describe("manipüle URL parametreleri", () => {
  it("token içeren değerler reddedilir", () => {
    assert.equal(sanitizeAttributionScalar("utm_campaign", "evil?access_token=1"), null);
  });

  it("gclid + meta paid → belirsiz", () => {
    const r = classifyMarketingTouch(
      {
        gclid: "g",
        utm_source: "facebook",
        utm_medium: "paid_social",
        campaign_id: "1",
      },
      null
    );
    assert.equal(r.channel, "unknown");
    assert.equal(r.ambiguous, true);
  });
});