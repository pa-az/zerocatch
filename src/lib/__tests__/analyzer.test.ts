import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseGeminiRateLimit } from "../analyzer";

describe("ZeroCatch Gemini rate-limit parser", () => {
  it("extracts RetryInfo delay and quota metrics for transient 429s", () => {
    const body = JSON.stringify({
      error: {
        code: 429,
        message: "Rate limit exceeded. Please retry in 24s.",
        status: "RESOURCE_EXHAUSTED",
        details: [
          {
            "@type": "type.googleapis.com/google.rpc.QuotaFailure",
            violations: [{ quotaMetric: "generativelanguage.googleapis.com/generate_content_free_tier_requests", quotaValue: "15" }],
          },
          {
            "@type": "type.googleapis.com/google.rpc.RetryInfo",
            retryDelay: "24s",
          },
        ],
      },
    });

    const parsed = parseGeminiRateLimit(body);
    assert.equal(parsed.retryDelayMs, 24000);
    assert.equal(parsed.isHardZeroQuota, false);
    assert.match(parsed.summary, /15/);
  });

  it("flags limit: 0 / quotaValue=0 errors so callers do not wastefully retry", () => {
    const body = JSON.stringify({
      error: {
        code: 429,
        message: "Quota exceeded for quota metric 'Search grounding', limit: 0",
        status: "RESOURCE_EXHAUSTED",
        details: [
          {
            "@type": "type.googleapis.com/google.rpc.QuotaFailure",
            violations: [{ quotaId: "GenerateContentSearchRequests", quotaValue: "0" }],
          },
        ],
      },
    });

    const parsed = parseGeminiRateLimit(body);
    assert.equal(parsed.isHardZeroQuota, true);
  });
});
