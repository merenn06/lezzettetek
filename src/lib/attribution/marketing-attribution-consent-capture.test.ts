import assert from "node:assert/strict";
import { describe, it, beforeEach, afterEach } from "node:test";
import { MARKETING_ATTRIBUTION_STORAGE_KEY } from "./marketing-attribution-storage";
import {
  buildTouchFromLocation,
  mergeAttributionTouchIntoState,
  observeMarketingAttributionFromBrowser,
  attributionTouchIdentityKey,
} from "./marketing-attribution-store";
import {
  META_CONSENT_STORAGE_KEY,
  MARKETING_CONSENT_CHANGED_EVENT,
  setMarketingConsent,
} from "@/lib/meta/consent";
import { captureMarketingAttributionFromCurrentPage } from "./marketing-attribution-store";
import { CLASSIFICATION_VERSION } from "./channels";

const memory = new Map<string, string>();

function installBrowserStorage() {
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
    clear: () => memory.clear(),
    key: () => null,
    length: 0,
  };
  // @ts-expect-error test global
  global.localStorage = storage;
  const listeners = new Map<string, Set<(e: Event) => void>>();
  // @ts-expect-error test global
  global.window = {
    localStorage: storage,
    location: { hostname: "www.lezzettetek.com", protocol: "https:", href: "" },
    addEventListener(type: string, handler: (e: Event) => void) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(handler);
    },
    removeEventListener(type: string, handler: (e: Event) => void) {
      listeners.get(type)?.delete(handler);
    },
    dispatchEvent(event: Event) {
      listeners.get(event.type)?.forEach((handler) => handler(event));
      return true;
    },
  };
  // @ts-expect-error test global
  global.document = { referrer: "", cookie: "" };
}

describe("consent sonrası attribution capture", () => {
  const envBackup = { ...process.env };

  beforeEach(() => {
    memory.clear();
    installBrowserStorage();
    process.env.ORDER_SOURCE_ATTRIBUTION_ENABLED = "true";
    process.env.NEXT_PUBLIC_ORDER_SOURCE_ATTRIBUTION_ENABLED = "true";
    process.env.NODE_ENV = "production";
  });

  afterEach(() => {
    process.env = { ...envBackup };
  });

  function grantConsent() {
    localStorage.setItem(META_CONSENT_STORAGE_KEY, "granted");
  }

  function denyConsent() {
    localStorage.setItem(META_CONSENT_STORAGE_KEY, "denied");
  }

  function readState() {
    const raw = localStorage.getItem(MARKETING_ATTRIBUTION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  }

  const googleHref =
    "https://www.lezzettetek.com/?utm_source=google&utm_medium=cpc&utm_campaign=attribution_test&utm_content=test_reklam";
  const igHref =
    "https://www.lezzettetek.com/?utm_source=instagram&utm_medium=paid_social&utm_campaign=ig_test&campaign_id=120&ad_id=1";
  const fbHref =
    "https://www.lezzettetek.com/?utm_source=facebook&utm_medium=paid_social&utm_campaign=fb_test&campaign_id=99";

  it("izin yokken depolama yapılmaz (observe temizler)", () => {
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    assert.equal(localStorage.getItem(MARKETING_ATTRIBUTION_STORAGE_KEY), null);
  });

  it("Google Ads landing → çerez kabulü → yenilemeden capture (localStorage)", () => {
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    assert.equal(readState(), null);

    grantConsent();
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });

    const state = readState();
    assert.ok(state);
    assert.equal(state.first_touch.utm_source, "google");
    assert.equal(state.first_touch.channel, "google_ads");
    assert.equal(state.last_non_direct.utm_source, "google");
  });

  it("Instagram Ads landing → çerez kabulü → checkout verisi", () => {
    grantConsent();
    observeMarketingAttributionFromBrowser({ href: igHref, referrer: "" });
    const state = readState();
    assert.equal(state?.first_touch.channel, "meta_ads");
    assert.equal(state?.last_non_direct.utm_source, "instagram");
  });

  it("Facebook Ads landing → çerez kabulü", () => {
    grantConsent();
    observeMarketingAttributionFromBrowser({ href: fbHref, referrer: "" });
    const state = readState();
    assert.equal(state?.first_touch.channel, "meta_ads");
    assert.equal(state?.first_touch.utm_source, "facebook");
  });

  it("çerez reddi — depolama yok", () => {
    grantConsent();
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    assert.ok(readState());

    denyConsent();
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    assert.equal(readState(), null);
  });

  it("önceden izin verilmiş kullanıcı — ilk observe yazar", () => {
    grantConsent();
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    assert.equal(readState()?.first_touch.channel, "google_ads");
  });

  it("Google UTM + chatgpt.com referrer — utm_source google kalır", () => {
    grantConsent();
    const touch = buildTouchFromLocation({
      href: googleHref,
      referrer: "https://chatgpt.com/",
      siteHostname: "www.lezzettetek.com",
    });
    assert.equal(touch?.utm_source, "google");
    assert.equal(touch?.referrer_host, "chatgpt.com");
    assert.equal(touch?.channel, "google_ads");
  });

  it("tekrarlanan aynı capture — first/last bozulmaz", () => {
    grantConsent();
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    const first = readState();
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    const second = readState();
    assert.equal(
      attributionTouchIdentityKey(first.first_touch),
      attributionTouchIdentityKey(second.first_touch)
    );
    assert.equal(
      attributionTouchIdentityKey(first.last_non_direct),
      attributionTouchIdentityKey(second.last_non_direct)
    );
  });

  it("MARKETING_CONSENT_CHANGED_EVENT akışı — grant sonrası anında localStorage", () => {
    // @ts-expect-error test global
    global.window.location.href = googleHref;
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    assert.equal(readState(), null);

    const listener = () => {
      captureMarketingAttributionFromCurrentPage();
    };
    // @ts-expect-error test global
    global.window.addEventListener(MARKETING_CONSENT_CHANGED_EVENT, listener);
    setMarketingConsent("granted");
    // @ts-expect-error test global
    global.window.removeEventListener(MARKETING_CONSENT_CHANGED_EVENT, listener);

    const state = readState();
    assert.equal(state?.first_touch.utm_source, "google");
    assert.equal(state?.first_touch.channel, "google_ads");
  });

  it("izin geri çekilmesi — setMarketingConsent denied storage temizler", () => {
    grantConsent();
    observeMarketingAttributionFromBrowser({ href: googleHref, referrer: "" });
    assert.ok(readState());
    setMarketingConsent("denied");
    assert.equal(localStorage.getItem(MARKETING_ATTRIBUTION_STORAGE_KEY), null);
  });

  it("mergeAttributionTouchIntoState — aynı kimlik tekrarı state döndürür", () => {
    const touch = buildTouchFromLocation({
      href: googleHref,
      referrer: "",
      siteHostname: "www.lezzettetek.com",
    });
    assert.ok(touch);
    const base = {
      version: CLASSIFICATION_VERSION,
      first_touch: touch,
      last_non_direct: { ...touch },
      updated_at: touch.observed_at,
    };
    const touch2 = { ...touch, observed_at: new Date().toISOString() };
    const merged = mergeAttributionTouchIntoState(base, touch2);
    assert.equal(merged, base);
  });
});