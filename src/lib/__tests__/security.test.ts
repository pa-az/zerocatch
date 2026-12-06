import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertSafePublicUrl, checkRateLimit } from "../security";

describe("ZeroCatch security guards", () => {
  it("allows public HTTPS bank URLs", () => {
    const u = assertSafePublicUrl("https://www.cibc.com/en/special-offers/smart-cash-offer.html");
    assert.equal(u.hostname, "www.cibc.com");
  });

  it("blocks non-HTTPS, localhost, private LAN, and cloud metadata IPs", () => {
    const badUrls = [
      "http://www.cibc.com/offer",
      "https://localhost:3040/api/offers",
      "https://127.0.0.1/secret",
      "https://169.254.169.254/latest/meta-data/",
      "https://10.0.0.1/internal",
      "https://192.168.1.1/admin",
      "https://[::1]/secret",
      "file:///etc/passwd",
    ];
    for (const bad of badUrls) {
      assert.throws(() => assertSafePublicUrl(bad), `Expected ${bad} to be rejected`);
    }
  });

  it("enforces per-key sliding window rate limit", () => {
    const key = `test-ip-${Date.now()}`;
    const t0 = 1_000_000;
    assert.equal(checkRateLimit(key, 2, 60_000, t0).allowed, true);
    assert.equal(checkRateLimit(key, 2, 60_000, t0 + 1000).allowed, true);
    const blocked = checkRateLimit(key, 2, 60_000, t0 + 2000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
    // Allowed again after window expires
    assert.equal(checkRateLimit(key, 2, 60_000, t0 + 61_000).allowed, true);
  });
});
