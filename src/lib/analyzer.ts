import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { homedir } from "node:os";
import path from "node:path";
import { assertSafePublicUrl } from "./security";
import { RawOfferTermsSchema, type OfferCategory, type RawOfferTerms } from "./types";

const execFileAsync = promisify(execFile);

const DEFAULT_GCP_PROJECT = process.env.GCP_PROJECT || "project-8f95cc33-7fe4-40c2-a91";
const DEFAULT_VERTEX_LOCATION = process.env.VERTEX_LOCATION || "global";
const DEFAULT_VERTEX_MODEL = process.env.VERTEX_MODEL || "gemini-3-flash-preview";

export interface FetchedPage {
  url: string;
  finalUrl: string;
  httpStatus: number;
  text: string;
  contentHash: string;
}

/**
 * Strips scripts, styles, SVGs, and excess whitespace from HTML into clean readable text.
 */
export function htmlToReadableText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|li|tr|h1|h2|h3|h4|h5|h6|section|article|br)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&rsquo;/gi, "'")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/[ \t]+/g, " ")
    .replace(/[ \t]*\r?\n[ \t]*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export async function fetchReadablePage(url: string): Promise<FetchedPage> {
  const safeUrl = assertSafePublicUrl(url);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const res = await fetch(safeUrl.toString(), {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-CA,en;q=0.9",
      },
    });
    if (res.url) {
      assertSafePublicUrl(res.url);
    }
    const contentLength = Number(res.headers.get("content-length") ?? "0");
    if (contentLength > 2_500_000) {
      throw new Error("Target page is too large to analyze.");
    }
    const html = (await res.text()).slice(0, 2_500_000);
    const text = htmlToReadableText(html);
    const contentHash = createHash("sha256").update(text).digest("hex").slice(0, 16);
    return {
      url,
      finalUrl: res.url || url,
      httpStatus: res.status,
      text,
      contentHash,
    };
  } finally {
    clearTimeout(timeout);
  }
}

let cachedGcloudToken: { token: string; expiresAt: number } | null = null;

async function getGcloudAccessToken(): Promise<string> {
  if (cachedGcloudToken && Date.now() < cachedGcloudToken.expiresAt) {
    return cachedGcloudToken.token;
  }
  const candidates = [
    process.env.GCLOUD_BIN,
    path.join(homedir(), "google-cloud-sdk", "bin", "gcloud"),
    "gcloud",
  ].filter(Boolean) as string[];

  let lastError: unknown;
  for (const bin of candidates) {
    try {
      const { stdout } = await execFileAsync(bin, ["auth", "print-access-token"], {
        timeout: 8000,
      });
      const token = stdout.trim();
      if (token) {
        cachedGcloudToken = { token, expiresAt: Date.now() + 25 * 60_000 };
        return token;
      }
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error(
    `Unable to obtain Google Cloud access token (set GEMINI_API_KEY or authenticate gcloud): ${String(lastError)}`
  );
}

interface GeminiCallOptions {
  prompt: string;
  useGoogleSearch?: boolean;
  maxRetries?: number;
  maxRetryWaitMs?: number;
}

export interface RateLimitInfo {
  retryDelayMs: number | null;
  isHardZeroQuota: boolean;
  summary: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Extracts Google API RetryInfo delay and whether a 429 is a hard zero-quota error (limit: 0).
 */
export function parseGeminiRateLimit(errBody: string): RateLimitInfo {
  let retryDelayMs: number | null = null;
  let isHardZeroQuota = false;
  let summary = errBody.slice(0, 600);

  try {
    const parsed = JSON.parse(errBody) as {
      error?: {
        message?: string;
        details?: Array<{
          "@type"?: string;
          retryDelay?: string;
          violations?: Array<{ quotaMetric?: string; quotaId?: string; quotaValue?: string }>;
        }>;
      };
    };
    const err = parsed.error;
    if (err?.message) {
      summary = err.message;
      if (/\blimit:\s*0\b/i.test(err.message)) {
        isHardZeroQuota = true;
      }
    }
    for (const detail of err?.details ?? []) {
      if (detail.retryDelay) {
        const match = /^([\d.]+)s$/i.exec(detail.retryDelay.trim());
        if (match) {
          retryDelayMs = Math.ceil(Number(match[1]) * 1000);
        }
      }
      if (detail.violations?.length) {
        const metrics = detail.violations
          .map((v) => `${v.quotaId || v.quotaMetric || "quota"}${v.quotaValue !== undefined ? `=${v.quotaValue}` : ""}`)
          .join(", ");
        if (detail.violations.some((v) => v.quotaValue === "0")) {
          isHardZeroQuota = true;
        }
        if (metrics) {
          summary = `${summary} [${metrics}]`;
        }
      }
    }
  } catch {
    // Non-JSON error body; keep sliced summary
  }

  return { retryDelayMs, isHardZeroQuota, summary: summary.slice(0, 600) };
}

export class GeminiRateLimitError extends Error {
  readonly status: number;
  readonly isHardZeroQuota: boolean;
  constructor(status: number, info: RateLimitInfo) {
    super(`Gemini request failed (${status}): ${info.summary}`);
    this.name = "GeminiRateLimitError";
    this.status = status;
    this.isHardZeroQuota = info.isHardZeroQuota;
  }
}

async function callGemini(options: GeminiCallOptions): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const tools = options.useGoogleSearch ? [{ google_search: {} }] : undefined;
  const maxRetries = options.maxRetries ?? 1;
  const maxRetryWaitMs = options.maxRetryWaitMs ?? 6_000;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.1,
    responseMimeType: options.useGoogleSearch ? "text/plain" : "application/json",
  };
  if (!apiKey) {
    generationConfig.thinkingConfig = { thinkingLevel: "LOW" };
  }

  const body: Record<string, unknown> = {
    contents: [
      {
        role: "user",
        parts: [{ text: options.prompt }],
      },
    ],
    generationConfig,
  };
  if (tools) {
    body.tools = tools;
  }

  let endpoint: string;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (apiKey) {
    const model = process.env.GEMINI_API_MODEL || "gemini-3.5-flash-lite";
    endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  } else {
    const token = await getGcloudAccessToken();
    const host =
      DEFAULT_VERTEX_LOCATION === "global"
        ? "aiplatform.googleapis.com"
        : `${DEFAULT_VERTEX_LOCATION}-aiplatform.googleapis.com`;
    endpoint = `https://${host}/v1/projects/${DEFAULT_GCP_PROJECT}/locations/${DEFAULT_VERTEX_LOCATION}/publishers/google/models/${DEFAULT_VERTEX_MODEL}:generateContent`;
    headers.Authorization = `Bearer ${token}`;
  }

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55_000);
    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify(body),
    }).finally(() => clearTimeout(timeout));

    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
      if (!text.trim()) {
        throw new Error("Gemini returned an empty response.");
      }
      return text;
    }

    const errBody = await res.text();
    if (res.status === 429 || res.status === 503) {
      const info = parseGeminiRateLimit(errBody);
      const canRetry =
        attempt < maxRetries &&
        !info.isHardZeroQuota &&
        (info.retryDelayMs === null || info.retryDelayMs + 1000 <= maxRetryWaitMs);
      if (canRetry) {
        const defaultDelay = Math.min(maxRetryWaitMs, 15_000 * (attempt + 1));
        const waitMs = info.retryDelayMs !== null ? info.retryDelayMs + 1000 : defaultDelay;
        console.warn(
          `[rate-limit] HTTP ${res.status}, retrying in ${Math.round(waitMs / 1000)}s (attempt ${attempt + 1}/${maxRetries})...`
        );
        await sleep(waitMs);
        continue;
      }
      throw new GeminiRateLimitError(res.status, info);
    }

    throw new Error(`Gemini request failed (${res.status}): ${errBody.slice(0, 600)}`);
  }

  throw new Error("Gemini request failed after retries.");
}

function extractJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error("Model output did not contain a valid JSON object.");
  }
  return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export interface AnalyzeInput {
  text?: string;
  url?: string;
  institutionHint?: string;
  institutionColorHint?: string;
  slugHint?: string;
  categoryHint?: OfferCategory;
  useGoogleSearch?: boolean;
  searchQuery?: string;
  verificationMethodHint?: RawOfferTerms["verificationMethod"];
  maxRetries?: number;
  maxRetryWaitMs?: number;
}

const EXTRACTION_INSTRUCTIONS = `You are ZeroCatch, an impartial Canadian consumer finance analyst.
Extract the EXACT promotional terms of a bank, savings, brokerage, telecom/internet, or fintech/cashback sign-up or switch offer into a single strict JSON object.
Be conservative and honest: never inflate bonuses, and NEVER count credit limits, cash advances, loans, overdrafts, or generic "earn up to $X/year in cashback or interest" marketing estimates as headlineBonus. Only count concrete one-time sign-up bonuses, referral credits, bill credits, transfer matches, or free-month credits. Always identify recurring monthly fees (for telecom/internet, set monthlyFee to 0 if the user is just switching an existing phone/internet bill rather than paying an extra fee, and note the monthly plan cost in bonusNote), minimum balance waivers, clawback windows, direct-deposit rules, and new-client lookbacks.

If an offer is a percentage match (e.g., 1% match on $25,000+), compute headlineBonus for the minimum qualifying tier (e.g., $250 on $25,000) and explain the scaling in bonusNote.
If an offer is an interest rate boost (e.g., 5.0% for 5 months vs ~2.5% base, or an ongoing direct-deposit boost calculated over 12 months), estimate headlineBonus conservatively for a $10,000 deposit over the promo duration (or 12 months if ongoing) and explain the assumption in bonusNote.

Return ONLY valid JSON matching this exact shape (no markdown fences, no commentary):
{
  "institution": "string (e.g. CIBC, Freedom Mobile, KOHO)",
  "category": "chequing" | "savings" | "brokerage" | "bundle" | "telecom" | "fintech",
  "title": "string (concise offer headline, e.g. CIBC Smart Account $600 Cash Offer)",
  "accountName": "string (official account product name)",
  "summary": "string (1-2 crisp, plain-English sentences summarizing the real deal)",
  "promoUrl": "string (official HTTPS URL)",
  "termsUrl": "string or null",
  "headlineBonus": number (CAD dollars, >= 0),
  "bonusType": "cash" | "match_percent" | "perk_value" | "interest_boost",
  "bonusNote": "string or null",
  "monthlyFee": number (CAD per month, 0 if no-fee),
  "feeWaiverMinBalance": number or null (minimum balance to waive monthly fee, null if no waiver or already free),
  "introFeeFreeMonths": number (integer >= 0, months where monthly fee is waived upfront),
  "minHoldMonths": number (months you must keep the account open to earn & keep the bonus),
  "clawbackWindowMonths": number (months during which closing/downgrading forfeits the bonus),
  "requiresDirectDeposit": boolean,
  "directDepositMinAmount": number or null,
  "directDepositMonths": number or null,
  "requiresBillOrPadCount": number (integer >= 0, count of recurring bill payments or PADs needed),
  "requiresBundleProduct": boolean (true if a second product like a credit card or savings account is required for the headline bonus),
  "minInvestedTransfer": number or null (minimum investment transfer in CAD for brokerage offers),
  "minCashDeposit": number or null (minimum cash deposit required for chequing/savings offers),
  "creditImpact": "none" | "soft" | "hard" | "unknown",
  "newCustomersOnly": boolean,
  "priorCustomerLookbackYears": number or null,
  "eligibleProvinces": "string (e.g. All of Canada or Excludes Quebec)",
  "offerExpiresAt": "YYYY-MM-DD or null",
  "payoutTimelineDays": number or null,
  "requirements": [
    {
      "id": "short-slug",
      "label": "Short imperative step",
      "detail": "Exact requirement detail",
      "deadlineDays": number or null,
      "type": "open_account" | "direct_deposit" | "bill_payment" | "pre_authorized_debit" | "deposit_cash" | "transfer_assets" | "debit_purchases" | "bundle_product" | "hold_account" | "other"
    }
  ],
  "finePrintGotchas": ["string (3-5 sharpest hidden traps or exclusions from fine print)"],
  "exitInstruction": "string (clear, specific 1-sentence instruction on how to safely close or downgrade once the hold period ends)"
}`;

export async function analyzeOffer(input: AnalyzeInput): Promise<{
  offer: RawOfferTerms;
  sourceHash: string | null;
  verificationMethod: RawOfferTerms["verificationMethod"];
}> {
  let sourceText = input.text?.trim() ?? "";
  let resolvedUrl = input.url?.trim() ?? "";
  let sourceHash: string | null = null;
  let verificationMethod: RawOfferTerms["verificationMethod"] =
    input.verificationMethodHint ?? "user_pasted";

  if (resolvedUrl && !sourceText && !input.useGoogleSearch) {
    const fetched = await fetchReadablePage(resolvedUrl);
    if (fetched.httpStatus >= 200 && fetched.httpStatus < 400 && fetched.text.length > 400) {
      sourceText = fetched.text.slice(0, 28_000);
      resolvedUrl = fetched.finalUrl;
      sourceHash = fetched.contentHash;
      verificationMethod = "live_html_ai";
    }
  }

  let prompt: string;
  let useSearch = Boolean(input.useGoogleSearch);

  if (sourceText.length >= 120) {
    prompt = `${EXTRACTION_INSTRUCTIONS}

Institution hint: ${input.institutionHint ?? "Determine from text"}
Category hint: ${input.categoryHint ?? "Determine from text"}
Source URL: ${resolvedUrl || "User pasted text"}
Today's date: ${new Date().toISOString().slice(0, 10)}

--- OFFER PAGE / FINE PRINT TEXT ---
${sourceText.slice(0, 28_000)}
--- END TEXT ---`;
  } else {
    useSearch = true;
    verificationMethod = "search_grounded_ai";
    const query =
      input.searchQuery ||
      `${input.institutionHint ?? ""} ${resolvedUrl} Canada bank brokerage sign up bonus promotion terms`.trim();
    prompt = `${EXTRACTION_INSTRUCTIONS}

Find the CURRENT active Canadian offer details using Google Search for:
Query: ${query}
Official URL (if known): ${resolvedUrl || "Find official institution promo URL"}
Institution hint: ${input.institutionHint ?? "Determine from search results"}
Category hint: ${input.categoryHint ?? "Determine from search results"}
Today's date: ${new Date().toISOString().slice(0, 10)}`;
  }

  const rawReply = await callGemini({
    prompt,
    useGoogleSearch: useSearch,
    maxRetries: input.maxRetries,
    maxRetryWaitMs: input.maxRetryWaitMs,
  });
  const parsed = extractJsonObject(rawReply);

  const institution = String(parsed.institution || input.institutionHint || "Canadian Institution");
  const title = String(parsed.title || `${institution} Promotional Offer`);
  const slug = input.slugHint || slugify(`${institution}-${parsed.accountName || title}`);
  const finalPromoUrl =
    typeof parsed.promoUrl === "string" && parsed.promoUrl.startsWith("http")
      ? parsed.promoUrl
      : resolvedUrl.startsWith("http")
        ? resolvedUrl
        : "https://www.canada.ca/en/financial-consumer-agency.html";

  const candidate = {
    ...parsed,
    id: slug,
    slug,
    institution,
    institutionColor: input.institutionColorHint || "#1d4ed8",
    country: "CA" as const,
    category: input.categoryHint || parsed.category || "chequing",
    promoUrl: finalPromoUrl,
    termsUrl:
      typeof parsed.termsUrl === "string" && parsed.termsUrl.startsWith("http")
        ? parsed.termsUrl
        : null,
    lastVerifiedAt: new Date().toISOString(),
    verificationMethod,
    sourceHash,
  };

  const offer = RawOfferTermsSchema.parse(candidate);
  return { offer, sourceHash, verificationMethod };
}
