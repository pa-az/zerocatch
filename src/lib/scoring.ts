import type {
  FrictionLabel,
  PlaybookStep,
  RawOfferTerms,
  RedFlag,
  ScoredOffer,
  ScoringPreferences,
  StrategyBreakdown,
  VerdictLabel,
} from "./types";

export const DEFAULT_PREFERENCES: ScoringPreferences = {
  hisaRate: 0.035,
  avoidCashLockup: false,
};

function roundDollars(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/**
 * Computes the cheapest honest cost path (pay monthly fee vs. lock up minimum balance to waive fee)
 * plus any idle cash opportunity cost required by the promotion itself.
 */
export function computeStrategyBreakdown(
  offer: RawOfferTerms,
  prefs: ScoringPreferences = DEFAULT_PREFERENCES
): StrategyBreakdown {
  const holdMonths = Math.max(offer.minHoldMonths, offer.clawbackWindowMonths, 1);
  const billableMonths = Math.max(0, holdMonths - offer.introFeeFreeMonths);
  const payFeeTotal = roundDollars(offer.monthlyFee * billableMonths);

  // Opportunity cost of any mandatory cash deposit (even on no-fee accounts)
  const mandatoryCash = offer.minCashDeposit ?? 0;

  if (offer.monthlyFee <= 0 || billableMonths <= 0) {
    // Only calculate opportunity cost if mandatory cash sits in a 0% chequing account
    const idleCash = offer.category === "chequing" ? mandatoryCash : 0;
    const oppCost = roundDollars(idleCash * prefs.hisaRate * (holdMonths / 12));
    return {
      strategy: "no_fee",
      strategyExplanation:
        offer.monthlyFee <= 0
          ? "No monthly account fee — zero fee drag."
          : `First ${offer.introFeeFreeMonths} months are fee-free, covering the holding window.`,
      totalFees: 0,
      idleCashLocked: idleCash,
      opportunityCost: oppCost,
      totalCost: oppCost,
      trueNetValue: roundDollars(offer.headlineBonus - oppCost),
      alternativeCost: null,
      alternativeDescription: null,
    };
  }

  const waiverBalance = offer.feeWaiverMinBalance;
  const canWaive = waiverBalance !== null && waiverBalance > 0;
  const chequingIdleCash = offer.category === "chequing" ? mandatoryCash : 0;
  const waiverLockedCash = canWaive ? Math.max(waiverBalance, chequingIdleCash) : 0;
  const waiverOppCost = canWaive
    ? roundDollars(waiverLockedCash * prefs.hisaRate * (billableMonths / 12))
    : Infinity;

  const payFeeMandatoryOppCost = roundDollars(
    chequingIdleCash * prefs.hisaRate * (holdMonths / 12)
  );
  const payFeeTotalCost = roundDollars(payFeeTotal + payFeeMandatoryOppCost);

  const shouldWaive = canWaive && !prefs.avoidCashLockup && waiverOppCost <= payFeeTotalCost;

  if (shouldWaive && waiverBalance !== null) {
    const lockedCash = waiverLockedCash;
    const savedVsFees = roundDollars(payFeeTotalCost - waiverOppCost);
    return {
      strategy: "waive_with_balance",
      strategyExplanation:
        savedVsFees > 0
          ? `Keep $${lockedCash.toLocaleString("en-CA")} in the account to waive $${offer.monthlyFee.toFixed(2)}/mo fees — saves $${savedVsFees.toFixed(0)} vs. paying fees (assuming ${(prefs.hisaRate * 100).toFixed(1)}% HISA rate).`
          : `Keep $${lockedCash.toLocaleString("en-CA")} to waive monthly fees.`,
      totalFees: 0,
      idleCashLocked: lockedCash,
      opportunityCost: waiverOppCost,
      totalCost: waiverOppCost,
      trueNetValue: roundDollars(offer.headlineBonus - waiverOppCost),
      alternativeCost: payFeeTotalCost,
      alternativeDescription: `Paying $${offer.monthlyFee.toFixed(2)}/mo for ${billableMonths} mo would cost $${payFeeTotalCost.toFixed(0)}.`,
    };
  }

  return {
    strategy: "pay_monthly_fee",
    strategyExplanation: prefs.avoidCashLockup && canWaive
      ? `Paying $${offer.monthlyFee.toFixed(2)}/mo for ${billableMonths} mo keeps your cash free instead of locking $${waiverBalance?.toLocaleString("en-CA")}.`
      : `Paying $${offer.monthlyFee.toFixed(2)}/mo for ${billableMonths} mo costs less than tying up cash.`,
    totalFees: payFeeTotal,
    idleCashLocked: offer.category === "chequing" ? mandatoryCash : 0,
    opportunityCost: payFeeMandatoryOppCost,
    totalCost: payFeeTotalCost,
    trueNetValue: roundDollars(offer.headlineBonus - payFeeTotalCost),
    alternativeCost: canWaive ? waiverOppCost : null,
    alternativeDescription: canWaive
      ? `Waiving fees with $${waiverBalance?.toLocaleString("en-CA")} locked would cost ~$${waiverOppCost.toFixed(0)} in lost HISA interest.`
      : null,
  };
}

/**
 * Estimates realistic hands-on time (in minutes) required to open, qualify, verify payout, and close/downgrade.
 */
export function estimateEffortMinutes(offer: RawOfferTerms): number {
  let minutes = 20; // Online application + ID verification
  if (offer.requiresDirectDeposit) {
    minutes += 15; // Updating payroll / HR portal + switching back later
  }
  if (offer.requiresBillOrPadCount > 0) {
    minutes += Math.min(offer.requiresBillOrPadCount * 7, 25);
  }
  if (offer.requiresBundleProduct) {
    minutes += 20; // Opening second account/card
  }
  if (offer.minInvestedTransfer && offer.minInvestedTransfer > 0) {
    minutes += 25; // Initiating T2033 / ATON transfer + uploading fee rebate receipt
  }
  if (offer.monthlyFee > 0 || offer.minHoldMonths >= 6) {
    minutes += 15; // Calling or messaging to downgrade/close cleanly after hold window
  } else {
    minutes += 5; // Optional cleanup
  }
  return minutes;
}

/**
 * Deterministic 0-100 friction score (0 = effortless no-strings money, 100 = heavy hoops).
 */
export function computeFrictionScore(
  offer: RawOfferTerms,
  breakdown: StrategyBreakdown
): { score: number; label: FrictionLabel } {
  let score = 5; // Base friction of opening any new financial account

  if (offer.requiresDirectDeposit) {
    const months = offer.directDepositMonths ?? 2;
    score += months >= 3 ? 24 : 18;
  }

  if (offer.requiresBillOrPadCount > 0) {
    score += Math.min(offer.requiresBillOrPadCount * 6, 16);
  }

  if (breakdown.idleCashLocked >= 5000) {
    score += 20;
  } else if (breakdown.idleCashLocked >= 3000) {
    score += 14;
  } else if (breakdown.idleCashLocked >= 500) {
    score += 7;
  }

  if (offer.minInvestedTransfer && offer.minInvestedTransfer > 0) {
    score += offer.minInvestedTransfer >= 100000 ? 28 : 16;
  }

  const holdMonths = Math.max(offer.minHoldMonths, offer.clawbackWindowMonths);
  if (holdMonths > 12) {
    score += 22;
  } else if (holdMonths >= 10) {
    score += 13;
  } else if (holdMonths >= 4) {
    score += 7;
  }

  if (offer.creditImpact === "hard") {
    score += 18;
  } else if (offer.creditImpact === "soft") {
    score += 2;
  }

  if (offer.requiresBundleProduct) {
    score += 14;
  }

  if (offer.monthlyFee > 0) {
    score += 6; // Risk of recurring fee if user forgets to downgrade/close
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  let label: FrictionLabel = "High";
  if (clamped <= 28) label = "Very Low";
  else if (clamped <= 48) label = "Low";
  else if (clamped <= 68) label = "Moderate";

  return { score: clamped, label };
}

export function detectRedFlags(
  offer: RawOfferTerms,
  breakdown: StrategyBreakdown
): RedFlag[] {
  const flags: RedFlag[] = [];

  if (offer.clawbackWindowMonths >= 6) {
    flags.push({
      severity: "warning",
      title: `${offer.clawbackWindowMonths}-month clawback window`,
      detail: `Closing or downgrading the account before ${offer.clawbackWindowMonths} months lets ${offer.institution} reverse the bonus.`,
    });
  }

  if (offer.monthlyFee > 0) {
    const feeLabel = `$${offer.monthlyFee.toFixed(2)}/mo`;
    flags.push({
      severity: breakdown.strategy === "pay_monthly_fee" ? "warning" : "caution",
      title: `Recurring ${feeLabel} fee if not waived or closed`,
      detail:
        offer.feeWaiverMinBalance !== null
          ? `Waived only if daily balance stays at or above $${offer.feeWaiverMinBalance.toLocaleString("en-CA")}. Dipping $1 below triggers the full monthly fee.`
          : `No balance waiver available — factor $${breakdown.totalFees.toFixed(0)} in fees into your net gain.`,
    });
  }

  if (offer.requiresDirectDeposit) {
    flags.push({
      severity: "caution",
      title: "Requires recurring payroll or pension direct deposit",
      detail:
        offer.directDepositMinAmount !== null
          ? `Must be an eligible automated deposit of at least $${offer.directDepositMinAmount.toLocaleString("en-CA")}/mo${offer.directDepositMonths ? ` for ${offer.directDepositMonths}+ consecutive months` : ""}. Manual e-Transfers usually do not count.`
          : "Manual e-Transfers or one-off bank transfers usually do not qualify — check HR payroll change lead time.",
    });
  }

  if (offer.creditImpact === "hard") {
    flags.push({
      severity: "warning",
      title: "Hard credit check required",
      detail: "Bundled credit products trigger a hard inquiry on your Canadian credit report.",
    });
  }

  if (offer.minInvestedTransfer && offer.minInvestedTransfer >= 25000) {
    flags.push({
      severity: "caution",
      title: `Requires $${offer.minInvestedTransfer.toLocaleString("en-CA")}+ asset transfer`,
      detail: "Best if you already hold eligible TFSA/RRSP/non-registered investments you can move in-kind. Confirm transfer-out fee reimbursement before initiating.",
    });
  }

  if (offer.priorCustomerLookbackYears && offer.priorCustomerLookbackYears > 0) {
    flags.push({
      severity: "caution",
      title: `New-client lookback (${offer.priorCustomerLookbackYears} yrs)`,
      detail: `Not eligible if you held this ${offer.institution} product within the past ${offer.priorCustomerLookbackYears} years.`,
    });
  }

  return flags;
}

export function buildPlaybook(
  offer: RawOfferTerms,
  breakdown: StrategyBreakdown
): PlaybookStep[] {
  const steps: PlaybookStep[] = [];
  let num = 1;

  steps.push({
    stepNumber: num++,
    timing: offer.offerExpiresAt ? `Before ${offer.offerExpiresAt}` : "Day 1",
    title: `Open ${offer.accountName} via the official promo link`,
    detail: `Confirm you meet the new-customer rule${offer.priorCustomerLookbackYears ? ` (no ${offer.institution} chequing in the past ${offer.priorCustomerLookbackYears} yrs)` : ""} and screenshot the promo terms on the day you apply.`,
  });

  if (breakdown.strategy === "waive_with_balance" && breakdown.idleCashLocked > 0) {
    steps.push({
      stepNumber: num++,
      timing: "Week 1",
      title: `Park $${breakdown.idleCashLocked.toLocaleString("en-CA")} buffer to waive monthly fees`,
      detail: `Deposit slightly more (e.g., $${(breakdown.idleCashLocked + 100).toLocaleString("en-CA")}) so a stray charge never drops your end-of-day balance under the waiver line.`,
    });
  }

  for (const req of offer.requirements) {
    if (req.type === "open_account" || req.type === "hold_account") continue;
    steps.push({
      stepNumber: num++,
      timing: req.deadlineDays ? `Within ${req.deadlineDays} days` : "Month 1–2",
      title: req.label,
      detail: req.detail,
    });
  }

  if (offer.payoutTimelineDays) {
    steps.push({
      stepNumber: num++,
      timing: `~${Math.round(offer.payoutTimelineDays / 30)} months after qualifying`,
      title: `Verify $${offer.headlineBonus.toLocaleString("en-CA")} bonus arrives`,
      detail: `Check your statement for the payout. If it hasn't posted after ${offer.payoutTimelineDays} days, contact ${offer.institution} support with your enrollment date.`,
    });
  }

  const exitMonths = Math.max(offer.minHoldMonths, offer.clawbackWindowMonths);
  steps.push({
    stepNumber: num++,
    timing: exitMonths > 0 ? `After Month ${exitMonths}` : "Once bonus clears",
    title: "Clean exit — keep your profit",
    detail: offer.exitInstruction,
  });

  return steps;
}

export function determineVerdict(
  offer: RawOfferTerms,
  breakdown: StrategyBreakdown,
  frictionScore: number,
  effectiveHourlyRate: number
): { verdict: VerdictLabel; reason: string } {
  const net = breakdown.trueNetValue;

  if (net < 50) {
    return {
      verdict: "Skip",
      reason: `After $${breakdown.totalCost.toFixed(0)} in fees/lost interest, net gain is only $${net.toFixed(0)} — not worth the hassle.`,
    };
  }

  if (net >= 250 && frictionScore <= 48 && effectiveHourlyRate >= 150) {
    return {
      verdict: "Strong Yes",
      reason: `Nets ~$${Math.round(net)} (~$${Math.round(effectiveHourlyRate)}/hr of effort) with manageable, predictable requirements.`,
    };
  }

  if (net >= 120 && frictionScore <= 68 && effectiveHourlyRate >= 80) {
    return {
      verdict: "Worth It",
      reason: `Solid ~$${Math.round(net)} net return once you follow the exit timeline.`,
    };
  }

  if (offer.minInvestedTransfer && offer.minInvestedTransfer >= 25000) {
    return {
      verdict: "Situational",
      reason: `Great payout if you already hold $${offer.minInvestedTransfer.toLocaleString("en-CA")}+ to move in-kind, otherwise skip.`,
    };
  }

  return {
    verdict: "Situational",
    reason: `Nets ~$${Math.round(net)}, but higher friction or lockup means only do it if it already fits your setup.`,
  };
}

export function scoreOffer(
  offer: RawOfferTerms,
  prefs: ScoringPreferences = DEFAULT_PREFERENCES
): ScoredOffer {
  const breakdown = computeStrategyBreakdown(offer, prefs);
  const estimatedMinutes = estimateEffortMinutes(offer);
  const effectiveHourlyRate = roundDollars(
    (breakdown.trueNetValue / estimatedMinutes) * 60
  );
  const { score: frictionScore, label: frictionLabel } = computeFrictionScore(
    offer,
    breakdown
  );
  const redFlags = detectRedFlags(offer, breakdown);
  const playbook = buildPlaybook(offer, breakdown);
  const { verdict, reason: verdictReason } = determineVerdict(
    offer,
    breakdown,
    frictionScore,
    effectiveHourlyRate
  );
  const recommendedExitMonths = Math.max(
    offer.minHoldMonths,
    offer.clawbackWindowMonths
  );

  return {
    raw: offer,
    breakdown,
    estimatedMinutes,
    effectiveHourlyRate,
    frictionScore,
    frictionLabel,
    verdict,
    verdictReason,
    redFlags,
    playbook,
    recommendedExitMonths,
  };
}
