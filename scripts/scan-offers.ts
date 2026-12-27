import fs from "node:fs";
import path from "node:path";
import { analyzeOffer, fetchReadablePage, GeminiRateLimitError } from "../src/lib/analyzer";
import { scoreOffer } from "../src/lib/scoring";
import type { OfferCategory, OffersCatalog, RawOfferTerms, ScanLogEntry } from "../src/lib/types";

interface WatchSource {
  id: string;
  slug: string;
  institution: string;
  institutionColor: string;
  category: OfferCategory;
  promoUrl: string;
  preferSearch?: boolean;
  searchHint: string;
}

const ROOT = process.cwd();
const SOURCES_PATH = path.join(ROOT, "sources", "canada.json");
const DATA_DIR = path.join(ROOT, "data");
const OFFERS_PATH = path.join(DATA_DIR, "offers.json");
const SCAN_LOG_PATH = path.join(DATA_DIR, "scan-log.json");

async function scanSingleSource(
  src: WatchSource,
  prev: RawOfferTerms | undefined,
  forceAll: boolean
): Promise<{ offer: RawOfferTerms | null; log: ScanLogEntry }> {
  let pageText = "";
  let httpStatus: number | null = null;
  let contentHash: string | null = null;

  try {
    const fetched = await fetchReadablePage(src.promoUrl);
    httpStatus = fetched.httpStatus;
    contentHash = fetched.contentHash;
    if (fetched.httpStatus >= 200 && fetched.httpStatus < 400 && fetched.text.length > 500) {
      pageText = fetched.text;
    }
  } catch {
    // Fall back to search-grounded extraction
  }

  if (!forceAll && prev && contentHash && prev.sourceHash === contentHash) {
    console.log(`[unchanged] ${src.institution} (hash ${contentHash})`);
    return {
      offer: { ...prev, lastVerifiedAt: new Date().toISOString() },
      log: {
        sourceId: src.id,
        institution: src.institution,
        url: src.promoUrl,
        checkedAt: new Date().toISOString(),
        status: "unchanged",
        httpStatus,
        contentHash,
        note: "Page text hash unchanged since last scan.",
      },
    };
  }

  try {
    // Use Google Search grounding when preferSearch is set, or when live HTML is blocked/JS-only/lacks promo details
    const hasPromoSignal =
      !src.preferSearch &&
      pageText.length > 500 &&
      /\$\d{2,4}|\bbonus\b|\bcash\b|\bmatch\b|\boffer\b/i.test(pageText);
    let useGoogleSearch = !hasPromoSignal;
    let usedPreferSearchHtmlFallback = false;

    let analyzed: Awaited<ReturnType<typeof analyzeOffer>>;
    try {
      analyzed = await analyzeOffer({
        text: useGoogleSearch ? undefined : pageText,
        url: src.promoUrl,
        institutionHint: src.institution,
        institutionColorHint: src.institutionColor,
        slugHint: src.slug,
        categoryHint: src.category,
        useGoogleSearch,
        searchQuery: src.searchHint,
        verificationMethodHint: useGoogleSearch ? "search_grounded_ai" : "live_html_ai",
        maxRetries: 2,
        maxRetryWaitMs: 70_000,
      });
    } catch (err) {
      // If Google Search grounding hits a quota/rate limit (429) and we already fetched readable HTML, fall back to direct HTML extraction
      if (err instanceof GeminiRateLimitError && useGoogleSearch && pageText.length > 500) {
        console.warn(`[fallback-html] ${src.institution}: search rate-limited, retrying with fetched HTML`);
        useGoogleSearch = false;
        usedPreferSearchHtmlFallback = Boolean(src.preferSearch);
        analyzed = await analyzeOffer({
          text: pageText,
          url: src.promoUrl,
          institutionHint: src.institution,
          institutionColorHint: src.institutionColor,
          slugHint: src.slug,
          categoryHint: src.category,
          useGoogleSearch: false,
          verificationMethodHint: "live_html_ai",
          maxRetries: 2,
          maxRetryWaitMs: 70_000,
        });
      } else {
        throw err;
      }
    }

    const { offer, verificationMethod } = analyzed;

    // Guard against overwriting a valid active bonus with a $0 or downgraded homepage-only extraction
    if (
      (offer.headlineBonus <= 0 && prev && prev.headlineBonus > 0) ||
      (usedPreferSearchHtmlFallback && prev && offer.headlineBonus < prev.headlineBonus)
    ) {
      console.log(`[kept-prev] ${src.institution} -> fallback returned $${offer.headlineBonus}; keeping previous $${prev.headlineBonus} offer`);
      return {
        offer: { ...prev, lastVerifiedAt: new Date().toISOString() },
        log: {
          sourceId: src.id,
          institution: src.institution,
          url: src.promoUrl,
          checkedAt: new Date().toISOString(),
          status: "unchanged",
          httpStatus,
          contentHash,
          note: `Scan returned $${offer.headlineBonus} on landing page; retained previous $${prev.headlineBonus} verified offer.`,
        },
      };
    }

    const scored = scoreOffer(offer);
    console.log(
      `[${verificationMethod}] ${src.institution} -> $${offer.headlineBonus} headline | $${Math.round(scored.breakdown.trueNetValue)} net | friction ${scored.frictionScore} | ${scored.verdict}`
    );

    return {
      offer: { ...offer, sourceHash: contentHash },
      log: {
        sourceId: src.id,
        institution: src.institution,
        url: src.promoUrl,
        checkedAt: new Date().toISOString(),
        status: useGoogleSearch ? "fallback_search" : "updated",
        httpStatus,
        contentHash,
        note: useGoogleSearch
          ? "Direct page was blocked or JS-only; verified via Google Search grounding."
          : "Fetched live promo HTML and extracted terms.",
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log(`[error] ${src.institution}: ${msg}`);
    return {
      offer: prev ?? null,
      log: {
        sourceId: src.id,
        institution: src.institution,
        url: src.promoUrl,
        checkedAt: new Date().toISOString(),
        status: "error",
        httpStatus,
        contentHash,
        note: msg,
      },
    };
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const forceAll = args.has("--force");
  const filterSlug = process.argv.find((a) => a.startsWith("--slug="))?.split("=")[1];

  const sources = JSON.parse(fs.readFileSync(SOURCES_PATH, "utf8")) as WatchSource[];
  const existingCatalog: OffersCatalog = fs.existsSync(OFFERS_PATH)
    ? (JSON.parse(fs.readFileSync(OFFERS_PATH, "utf8")) as OffersCatalog)
    : {
        generatedAt: new Date().toISOString(),
        country: "CA",
        defaultHisaRate: 0.035,
        offers: [],
      };

  const existingBySlug = new Map<string, RawOfferTerms>(
    existingCatalog.offers.map((o) => [o.slug, o])
  );

  const toScan = filterSlug ? sources.filter((s) => s.slug === filterSlug) : sources;
  const results: Array<{ offer: RawOfferTerms | null; log: ScanLogEntry }> = [];

  // Process in smaller batches with a brief pause to stay comfortably under Free-tier RPM limits
  const BATCH_SIZE = 2;
  for (let i = 0; i < toScan.length; i += BATCH_SIZE) {
    const batch = toScan.slice(i, i + BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map((src) => scanSingleSource(src, existingBySlug.get(src.slug), forceAll))
    );
    results.push(...batchResults);
    const ranAiInBatch = batchResults.some((r) => r.log.status !== "unchanged");
    if (ranAiInBatch && i + BATCH_SIZE < toScan.length) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  }

  const updatedMap = new Map(existingBySlug);
  for (const r of results) {
    if (r.offer) updatedMap.set(r.offer.slug, r.offer);
  }

  const orderedOffers = sources
    .map((s) => updatedMap.get(s.slug))
    .filter((o): o is RawOfferTerms => Boolean(o));

  const existingLogs: ScanLogEntry[] = fs.existsSync(SCAN_LOG_PATH)
    ? (JSON.parse(fs.readFileSync(SCAN_LOG_PATH, "utf8")) as ScanLogEntry[])
    : [];
  const logBySourceId = new Map<string, ScanLogEntry>(
    existingLogs.map((entry) => [entry.sourceId, entry])
  );
  for (const r of results) {
    logBySourceId.set(r.log.sourceId, r.log);
  }
  const orderedLogs = sources
    .map((s) => logBySourceId.get(s.id))
    .filter((entry): entry is ScanLogEntry => Boolean(entry));

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const nextCatalog: OffersCatalog = {
    generatedAt: new Date().toISOString(),
    country: "CA",
    defaultHisaRate: 0.035,
    offers: orderedOffers,
  };
  fs.writeFileSync(OFFERS_PATH, JSON.stringify(nextCatalog, null, 2));
  fs.writeFileSync(SCAN_LOG_PATH, JSON.stringify(orderedLogs, null, 2));
  console.log(`\nSaved ${orderedOffers.length} offers to ${OFFERS_PATH}`);

  const authErrors = results.filter(
    (r) =>
      r.log.status === "error" &&
      /401|UNAUTHENTICATED|API key not valid|ACCESS_TOKEN_TYPE_UNSUPPORTED/i.test(r.log.note)
  );
  if (authErrors.length > 0) {
    console.error(
      `::error::${authErrors.length} source(s) failed Gemini authentication (invalid GEMINI_API_KEY). Update the GEMINI_API_KEY secret with a valid Google AI Studio API key.`
    );
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
