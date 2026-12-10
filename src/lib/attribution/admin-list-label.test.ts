import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getAdminOrderSourceListLabel } from "./admin-list-label";

describe("admin kaynak etiketi", () => {
  it("eksik satır Bilinmiyor", () => {
    assert.equal(getAdminOrderSourceListLabel(null), "Bilinmiyor");
  });

  it("persist_failed yalnızca açık statüde", () => {
    assert.equal(
      getAdminOrderSourceListLabel({ channel_primary: "unknown", record_status: "persist_failed" }),
      "Kayıt başarısız"
    );
  });

  it("saved kanal gösterilir", () => {
    assert.equal(
      getAdminOrderSourceListLabel({ channel_primary: "google_ads", record_status: "saved" }),
      "Google Ads"
    );
  });
});