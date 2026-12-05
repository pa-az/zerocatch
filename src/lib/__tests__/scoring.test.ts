import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeStrategyBreakdown, scoreOffer } from "../scoring";
import { generateOfferReminderIcs } from "../ics";
import type { RawOfferTerms } from "../types";

const baseOffer: RawOfferTerms = {
  id: "test-cibc",
  slug: "cibc-smart-account",
  institution: "CIBC",
  institutionColor: "#c41f3e",
  country: "CA",
  category: "chequing",
  title: "CIBC Smart Account $600 Cash Offer",
  accountName: "CIBC Smart Account",
  summary: "Earn $600 cash with recurring direct deposit and 2 bill payments.",
  promoUrl: "https://www.cibc.com/en/special-offers/smart-cash-offer.html",
  termsUrl: null,
  headlineBonus: 600,
  bonusType: "cash",
  bonusNote: null,
  monthlyFee: 16.95,
  feeWaiverMinBalance: 4000,
  introFeeFreeMonths: 0,
  minHoldMonths: 12,
  clawbackWindowMonths: 12,
  requiresDirectDeposit: true,
  directDepositMinAmount: 500,
  directDepositMonths: 2,
  requiresBillOrPadCount: 2,
  requiresBundleProduct: false,
  minInvestedTransfer: null,
  minCashDeposit: null,
  creditImpact: "none",
  newCustomersOnly: true,
  priorCustomerLookbackYears: 5,
  eligibleProvinces: "All of Canada",
  offerExpiresAt: "2027-03-31",
  payoutTimelineDays: 120,
  requirements: [
    {
      id: "dd",
      label: "Set up $500+/mo direct deposit",
      detail: "Route payroll or pension deposit within 60 days.",
      deadlineDays: 60,
      type: "direct_deposit",
    },
  ],
  finePrintGotchas: ["Must keep open for 12 months."],
  exitInstruction: "Switch direct deposit out and close or downgrade to a no-fee option after Month 12.",
  lastVerifiedAt: "2026-12-05T00:00:00Z",
  verificationMethod: "curated_verified",
  sourceHash: null,
};

describe("ZeroCatch deterministic scoring engine", () => {
  it("picks minimum-balance fee waiver when cheaper than paying monthly fees", () => {
    const breakdown = computeStrategyBreakdown(baseOffer, {
      hisaRate: 0.035,
      avoidCashLockup: false,
    });
    // Fee: 16.95 * 12 = 203.40; Opportunity cost: 4000 * 0.035 = 140.00
    assert.equal(breakdown.strategy, "waive_with_balance");
    assert.equal(breakdown.opportunityCost, 140);
    assert.equal(breakdown.totalFees, 0);
    assert.equal(breakdown.trueNetValue, 460);
  });

  it("respects avoidCashLockup preference and charges monthly fee instead", () => {
    const breakdown = computeStrategyBreakdown(baseOffer, {
      hisaRate: 0.035,
      avoidCashLockup: true,
    });
    assert.equal(breakdown.strategy, "pay_monthly_fee");
    assert.equal(breakdown.idleCashLocked, 0);
    assert.equal(breakdown.totalFees, 203.4);
    assert.equal(breakdown.trueNetValue, 396.6);
  });

  it("marks zero-fee, no-lockup digital bank offers as Very Low or Low friction Strong Yes", () => {
    const simplii: RawOfferTerms = {
      ...baseOffer,
      id: "test-simplii",
      slug: "simplii-no-fee",
      institution: "Simplii Financial",
      headlineBonus: 350,
      monthlyFee: 0,
      feeWaiverMinBalance: null,
      minHoldMonths: 4,
      clawbackWindowMonths: 4,
      requiresBillOrPadCount: 0,
      priorCustomerLookbackYears: null,
    };
    const scored = scoreOffer(simplii);
    assert.equal(scored.breakdown.strategy, "no_fee");
    assert.equal(scored.breakdown.trueNetValue, 350);
    assert.ok(scored.frictionScore <= 35, `Expected low friction, got ${scored.frictionScore}`);
    assert.equal(scored.verdict, "Strong Yes");
  });

  it("marks offers whose fees wipe out the bonus as Skip", () => {
    const badOffer: RawOfferTerms = {
      ...baseOffer,
      headlineBonus: 150,
      monthlyFee: 25,
      feeWaiverMinBalance: null,
      minHoldMonths: 12,
      clawbackWindowMonths: 12,
    };
    const scored = scoreOffer(badOffer);
    assert.equal(scored.verdict, "Skip");
    assert.ok(scored.breakdown.trueNetValue < 0);
  });

  it("generates a valid .ics file with payout and safe exit events", () => {
    const scored = scoreOffer(baseOffer);
    const ics = generateOfferReminderIcs(scored, new Date("2026-12-05T00:00:00Z"));
    assert.ok(ics.includes("BEGIN:VCALENDAR"));
    assert.ok(ics.includes("Safe exit date: CIBC CIBC Smart Account"));
    assert.ok(ics.includes("Check $600 CIBC bonus payout"));
    assert.ok(ics.includes("END:VCALENDAR"));
  });
});
