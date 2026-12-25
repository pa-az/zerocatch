import { z } from "zod";

export const OfferCategorySchema = z.enum([
  "chequing",
  "savings",
  "brokerage",
  "bundle",
  "telecom",
  "fintech",
]);
export type OfferCategory = z.infer<typeof OfferCategorySchema>;

export const CreditImpactSchema = z.enum(["none", "soft", "hard", "unknown"]);
export type CreditImpact = z.infer<typeof CreditImpactSchema>;

export const OfferRequirementSchema = z.object({
  id: z.string(),
  label: z.string(),
  detail: z.string(),
  deadlineDays: z.number().int().nonnegative().nullable(),
  type: z.enum([
    "open_account",
    "direct_deposit",
    "bill_payment",
    "pre_authorized_debit",
    "deposit_cash",
    "transfer_assets",
    "debit_purchases",
    "bundle_product",
    "hold_account",
    "other",
  ]),
});
export type OfferRequirement = z.infer<typeof OfferRequirementSchema>;

const nonNegNumberOrZero = z.preprocess(
  (v) => (v === null || v === undefined ? 0 : v),
  z.number().nonnegative()
);
const nonNegIntOrZero = z.preprocess(
  (v) => (v === null || v === undefined ? 0 : v),
  z.number().int().nonnegative()
);
const nullableNonNegInt = z.preprocess(
  (v) => (v === undefined ? null : v),
  z.number().int().nonnegative().nullable()
);

/**
 * Structured facts extracted from an official promo page & T&Cs.
 * Numbers here are raw terms; all profit/friction/verdict math is computed deterministically.
 */
export const RawOfferTermsSchema = z.object({
  id: z.string(),
  slug: z.string(),
  institution: z.string(),
  institutionColor: z.string(),
  country: z.literal("CA"),
  category: OfferCategorySchema,
  title: z.string(),
  accountName: z.string(),
  summary: z.string(),
  promoUrl: z.string().url(),
  termsUrl: z.string().url().nullable(),

  // Financial terms (CAD)
  headlineBonus: nonNegNumberOrZero,
  bonusType: z.enum(["cash", "match_percent", "perk_value", "interest_boost"]),
  bonusNote: z.string().nullable(),
  monthlyFee: nonNegNumberOrZero,
  feeWaiverMinBalance: z.number().nonnegative().nullable(),
  introFeeFreeMonths: nonNegIntOrZero,

  // Commitments & constraints
  minHoldMonths: nonNegNumberOrZero,
  clawbackWindowMonths: nonNegNumberOrZero,
  requiresDirectDeposit: z.boolean(),
  directDepositMinAmount: z.number().nonnegative().nullable(),
  directDepositMonths: nullableNonNegInt,
  requiresBillOrPadCount: nonNegIntOrZero,
  requiresBundleProduct: z.boolean().default(false),
  minInvestedTransfer: z.number().nonnegative().nullable(),
  minCashDeposit: z.number().nonnegative().nullable(),
  creditImpact: CreditImpactSchema,
  newCustomersOnly: z.boolean(),
  priorCustomerLookbackYears: z.number().nonnegative().nullable(),
  eligibleProvinces: z.string().default("All of Canada"),

  // Dates & metadata
  offerExpiresAt: z.string().nullable(), // ISO date YYYY-MM-DD
  payoutTimelineDays: nullableNonNegInt,
  requirements: z.array(OfferRequirementSchema),
  finePrintGotchas: z.array(z.string()),
  exitInstruction: z.string(),

  // Provenance (transparency)
  lastVerifiedAt: z.string(), // ISO timestamp
  verificationMethod: z.enum(["live_html_ai", "search_grounded_ai", "curated_verified", "user_pasted"]),
  sourceHash: z.string().nullable(),
});

export type RawOfferTerms = z.infer<typeof RawOfferTermsSchema>;

export type FrictionLabel = "Very Low" | "Low" | "Moderate" | "High";
export type VerdictLabel = "Strong Yes" | "Worth It" | "Situational" | "Skip";
export type FeeStrategy = "no_fee" | "waive_with_balance" | "pay_monthly_fee";

export interface ScoringPreferences {
  /** User's alternative high-interest savings rate (annual decimal, e.g. 0.035 = 3.5%). */
  hisaRate: number;
  /** If true, user refuses to lock up idle cash to waive monthly fees and pays the fee instead. */
  avoidCashLockup: boolean;
}

export interface StrategyBreakdown {
  strategy: FeeStrategy;
  strategyExplanation: string;
  totalFees: number;
  idleCashLocked: number;
  opportunityCost: number;
  totalCost: number;
  trueNetValue: number;
  alternativeCost: number | null;
  alternativeDescription: string | null;
}

export interface RedFlag {
  severity: "warning" | "caution";
  title: string;
  detail: string;
}

export interface PlaybookStep {
  stepNumber: number;
  timing: string;
  title: string;
  detail: string;
}

export interface ScoredOffer {
  raw: RawOfferTerms;
  breakdown: StrategyBreakdown;
  estimatedMinutes: number;
  effectiveHourlyRate: number;
  frictionScore: number; // 0 (zero strings) to 100 (heavy strings)
  frictionLabel: FrictionLabel;
  verdict: VerdictLabel;
  verdictReason: string;
  redFlags: RedFlag[];
  playbook: PlaybookStep[];
  /** Suggested exit date calculated from today + max(minHoldMonths, clawbackWindowMonths) + 15 day buffer */
  recommendedExitMonths: number;
}

export interface OffersCatalog {
  generatedAt: string;
  country: "CA";
  defaultHisaRate: number;
  offers: RawOfferTerms[];
}

export interface ScanLogEntry {
  sourceId: string;
  institution: string;
  url: string;
  checkedAt: string;
  status: "updated" | "unchanged" | "fallback_search" | "error";
  httpStatus: number | null;
  contentHash: string | null;
  note: string;
}
