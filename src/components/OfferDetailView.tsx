"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Clock,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { RawOfferTerms, ScoringPreferences } from "@/lib/types";
import {
  CategoryPill,
  FrictionMeter,
  VerdictBadge,
  VerificationBadge,
  formatCAD,
} from "./OfferBadges";
import { CalendarDownloadButton } from "./CalendarDownloadButton";

const HISA_OPTIONS = [
  { label: "2.5%", value: 0.025 },
  { label: "3.5%", value: 0.035 },
  { label: "4.5%", value: 0.045 },
];

export function OfferDetailView({
  offer,
  initialPrefs = DEFAULT_PREFERENCES,
  compact = false,
}: {
  offer: RawOfferTerms;
  initialPrefs?: ScoringPreferences;
  compact?: boolean;
}) {
  const [prefs, setPrefs] = useState<ScoringPreferences>(initialPrefs);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  const storageKey = `zerocatch-checklist:${offer.slug}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        setCheckedSteps(JSON.parse(saved) as Record<number, boolean>);
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  function toggleStep(stepNumber: number) {
    setCheckedSteps((prev) => {
      const next = { ...prev, [stepNumber]: !prev[stepNumber] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const scored = useMemo(() => scoreOffer(offer, prefs), [offer, prefs]);
  const { breakdown } = scored;

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-7 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-3 w-3 rounded-full"
              style={{ backgroundColor: offer.institutionColor }}
            />
            <span className="text-sm font-semibold text-zinc-700">
              {offer.institution}
            </span>
            <CategoryPill category={offer.category} />
            <VerdictBadge verdict={scored.verdict} />
          </div>
          <VerificationBadge
            method={offer.verificationMethod}
            verifiedAt={offer.lastVerifiedAt}
          />
        </div>

        <h1
          className={`mt-3 font-bold tracking-tight text-zinc-950 ${
            compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"
          }`}
        >
          {offer.title}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-zinc-600 leading-relaxed">
          {offer.summary}
        </p>

        {/* Key Numbers Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-emerald-50/90 border border-emerald-200/70 p-3.5">
            <p className="text-xs font-medium text-emerald-800">True Net Profit</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-900 tabular-nums">
              {formatCAD(breakdown.trueNetValue)}
            </p>
            <p className="mt-0.5 text-[11px] text-emerald-700">
              Headline {formatCAD(offer.headlineBonus)} − {formatCAD(breakdown.totalCost)} cost
            </p>
          </div>

          <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3.5">
            <p className="text-xs font-medium text-zinc-500">Effective Rate</p>
            <p className="mt-1 text-2xl font-bold text-zinc-900 tabular-nums">
              {formatCAD(scored.effectiveHourlyRate)}
              <span className="text-sm font-medium text-zinc-500">/hr</span>
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 flex items-center gap-1">
              <Clock className="h-3 w-3" /> ~{scored.estimatedMinutes} min total effort
            </p>
          </div>

          <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3.5">
            <p className="text-xs font-medium text-zinc-500">Friction Level</p>
            <div className="mt-2">
              <FrictionMeter score={scored.frictionScore} label={scored.frictionLabel} />
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-500">
              Hold {scored.recommendedExitMonths} mo ·{" "}
              {offer.creditImpact === "hard"
                ? "Hard credit check"
                : offer.creditImpact === "soft"
                  ? "Soft credit check"
                  : "No credit impact"}
            </p>
          </div>

          <div className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3.5">
            <p className="text-xs font-medium text-zinc-500">Cash / Assets Needed</p>
            <p className="mt-1 text-xl font-bold text-zinc-900 tabular-nums">
              {offer.minInvestedTransfer
                ? formatCAD(offer.minInvestedTransfer)
                : breakdown.idleCashLocked > 0
                  ? formatCAD(breakdown.idleCashLocked)
                  : "$0"}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {offer.minInvestedTransfer
                ? "Invested transfer (in-kind)"
                : breakdown.idleCashLocked > 0
                  ? "Idle balance to waive fee"
                  : "Zero cash lockup"}
            </p>
          </div>
        </div>

        {/* Verdict Banner */}
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-zinc-900">
                ZeroCatch Verdict: {scored.verdict}
              </p>
              <p className="text-xs text-zinc-600 mt-0.5">{scored.verdictReason}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={offer.promoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors"
            >
              Official Promo Page
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            {offer.termsUrl && (
              <a
                href={offer.termsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Terms
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Honest Cost Math & Interactive Assumption Controls */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-zinc-500" />
            <h2 className="text-base font-bold text-zinc-900">
              The Honest Math (Adjust to Your Situation)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="text-zinc-500">Your HISA rate:</span>
              <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
                {HISA_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, hisaRate: opt.value }))}
                    className={`rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                      prefs.hisaRate === opt.value
                        ? "bg-white text-zinc-950 shadow-2xs"
                        : "text-zinc-500 hover:text-zinc-800"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {offer.feeWaiverMinBalance !== null && offer.monthlyFee > 0 && (
              <label className="inline-flex items-center gap-1.5 font-medium text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.avoidCashLockup}
                  onChange={(e) =>
                    setPrefs((p) => ({ ...p, avoidCashLockup: e.target.checked }))
                  }
                  className="rounded border-zinc-300 accent-emerald-700"
                />
                Don&apos;t lock up cash
              </label>
            )}
          </div>
        </div>

        <div className="mt-4 divide-y divide-zinc-100 rounded-xl border border-zinc-200 bg-zinc-50/50 text-sm">
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-600">
              Headline Bonus {offer.bonusNote ? `(${offer.bonusNote})` : ""}
            </span>
            <span className="font-semibold text-zinc-900 tabular-nums">
              +{formatCAD(offer.headlineBonus)}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-600">
              Monthly Account Fees{" "}
              <span className="text-xs text-zinc-400">
                (${offer.monthlyFee.toFixed(2)}/mo
                {offer.introFeeFreeMonths > 0
                  ? `, ${offer.introFeeFreeMonths} mo waived`
                  : ""}
                )
              </span>
            </span>
            <span className="font-medium text-zinc-700 tabular-nums">
              {breakdown.totalFees > 0 ? `-${formatCAD(breakdown.totalFees)}` : "$0"}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5">
            <span className="text-zinc-600">
              Lost Interest on Idle Cash{" "}
              <span className="text-xs text-zinc-400">
                ({formatCAD(breakdown.idleCashLocked)} at {(prefs.hisaRate * 100).toFixed(1)}%)
              </span>
            </span>
            <span className="font-medium text-zinc-700 tabular-nums">
              {breakdown.opportunityCost > 0
                ? `-${formatCAD(breakdown.opportunityCost)}`
                : "$0"}
            </span>
          </div>
          <div className="flex items-center justify-between bg-emerald-50/70 px-4 py-3 font-bold">
            <span className="text-emerald-950">True Net Cash Gain</span>
            <span className="text-emerald-800 text-base tabular-nums">
              {formatCAD(breakdown.trueNetValue)}
            </span>
          </div>
        </div>

        <p className="mt-3 text-xs text-zinc-600">
          <strong className="text-zinc-800">Recommended strategy:</strong>{" "}
          {breakdown.strategyExplanation}
          {breakdown.alternativeDescription ? ` (${breakdown.alternativeDescription})` : ""}
        </p>
      </div>

      {/* Red Flags & Fine Print Gotchas */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-2xs">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            <h2 className="text-base font-bold text-zinc-900">
              Red Flags &amp; Strings Attached
            </h2>
          </div>

          {scored.redFlags.length === 0 ? (
            <p className="mt-3 text-sm text-emerald-700">
              No major hidden traps detected — still review the official terms before applying.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {scored.redFlags.map((flag, i) => (
                <li
                  key={i}
                  className={`rounded-xl border p-3.5 ${
                    flag.severity === "warning"
                      ? "border-rose-200 bg-rose-50/60"
                      : "border-amber-200 bg-amber-50/60"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        flag.severity === "warning"
                          ? "text-rose-600"
                          : "text-amber-600"
                      }`}
                    />
                    <div>
                      <p className="text-xs font-bold text-zinc-900">{flag.title}</p>
                      <p className="mt-0.5 text-xs text-zinc-600 leading-relaxed">
                        {flag.detail}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {offer.finePrintGotchas.length > 0 && (
            <div className="mt-5 border-t border-zinc-100 pt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Fine-Print Notes
              </p>
              <ul className="mt-2 space-y-1.5 text-xs text-zinc-600 list-disc pl-4">
                {offer.finePrintGotchas.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Step-by-Step Playbook */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-2xs flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-bold text-zinc-900">
              Step-by-Step Playbook
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Check off steps as you complete them (saved locally in your browser).
            </p>

            <ol className="mt-4 space-y-3">
              {scored.playbook.map((step) => {
                const done = Boolean(checkedSteps[step.stepNumber]);
                return (
                  <li key={step.stepNumber}>
                    <button
                      type="button"
                      onClick={() => toggleStep(step.stepNumber)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                        done
                          ? "border-emerald-200 bg-emerald-50/50"
                          : "border-zinc-200 bg-zinc-50/60 hover:bg-zinc-50"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={`text-xs font-bold ${
                                done ? "line-through text-zinc-400" : "text-zinc-900"
                              }`}
                            >
                              {step.stepNumber}. {step.title}
                            </p>
                            <span className="rounded-md bg-white border border-zinc-200 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-600">
                              {step.timing}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                            {step.detail}
                          </p>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          <CalendarDownloadButton scored={scored} />
        </div>
      </div>
    </div>
  );
}
