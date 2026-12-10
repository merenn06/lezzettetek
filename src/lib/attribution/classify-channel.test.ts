import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  classifyMarketingTouch,
  resolveOrderChannelPrimary,
} from "./classify-channel";

describe("classifyMarketingTouch", () => {
  it("gclid → Google Ads", () => {
    const r = classifyMarketingTouch({ gclid: "abc123" }, null);
    assert.equal(r.channel, "google_ads");
    assert.equal(r.ambiguous, false);
  });

  it("yalnızca fbclid organik sosyal referrer ile Meta Ads değildir", () => {
    const r = classifyMarketingTouch(
      { fbclid: "IwAR12345678901234567890123456789012" },
      "l.instagram.com"
    );
    assert.equal(r.channel, "organic_social");
  });

  it("site_source_name=ig + paid + campaign_id → Meta Ads (facebook utm_source şart değil)", () => {
    const r = classifyMarketingTouch(
      {
        site_source_name: "ig",
        utm_medium: "paid_social",
        campaign_id: "120",
        placement: "instagram_stories",
      },
      null
    );
    assert.equal(r.channel, "meta_ads");
  });

  it("Meta ücretli UTM → Meta Ads", () => {
    const r = classifyMarketingTouch(
      { utm_source: "facebook", utm_medium: "paid_social", campaign_id: "120" },
      null
    );
    assert.equal(r.channel, "meta_ads");
  });

  it("gclid + Meta ücretli UTM → belirsiz", () => {
    const r = classifyMarketingTouch(
      {
        gclid: "x",
        utm_source: "facebook",
        utm_medium: "paid_social",
      },
      null
    );
    assert.equal(r.channel, "unknown");
    assert.equal(r.ambiguous, true);
  });

  it("utm_source=whatsapp → WhatsApp", () => {
    const r = classifyMarketingTouch({ utm_source: "whatsapp" }, null);
    assert.equal(r.channel, "whatsapp");
  });

  it("google referrer, parametre yok → organik Google", () => {
    const r = classifyMarketingTouch({}, "https://www.google.com/");
    assert.equal(r.channel, "organic_google");
  });

  it("referrer yok parametre yok → direct", () => {
    const r = classifyMarketingTouch({}, null);
    assert.equal(r.channel, "direct");
  });

  it("bilinmeyen harici referrer → referral", () => {
    const r = classifyMarketingTouch({}, "https://blog.example.com/path");
    assert.equal(r.channel, "referral");
  });
});

describe("resolveOrderChannelPrimary", () => {
  it("last non-direct öncelikli", () => {
    assert.equal(
      resolveOrderChannelPrimary({
        lastNonDirect: "google_ads",
        firstTouch: "direct",
      }),
      "google_ads"
    );
  });

  it("yalnızca direct → direct", () => {
    assert.equal(
      resolveOrderChannelPrimary({ lastNonDirect: "direct", firstTouch: "direct" }),
      "direct"
    );
  });
});