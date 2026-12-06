"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { RawOfferTerms, ScoringPreferences } from "@/lib/types";
import { EaseRing, VerdictText, categoryLabel, formatCAD } from "./OfferBadges";
import { CalendarDownloadButton } from "./CalendarDownloadButton";

const HISA_OPTIONS = [
  { label: "2.5%", value: 0.025 },
  { label: "3.5%", value: 0.035 },
  { label: "4.5%", value: 0.045 },
];

export function OfferDetailView({
  offer,
  initialPrefs = DEFAULT_PREFERENCES,
}: {
  offer: RawOfferTerms;
  initialPrefs?: ScoringPreferences;
}) {
  const [prefs, setPrefs] = useState<ScoringPreferences>(initialPrefs);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  const storageKey = `zerocatch-checklist:${offer.slug}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setCheckedSteps(JSON.parse(saved) as Record<number, boolean>);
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
    <article className="space-y-8 rounded-2xl border border-[#e6eaf0] bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
      {/* Header */}
      <header className="space-y-4 border-b border-[#e6eaf0] pb-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
            <span className="font-semibold text-[#0f172a]">{offer.institution}</span>
            <span>·</span>
            <span>{categoryLabel(offer.category)}</span>
            <span>·</span>
            <VerdictText verdict={scored.verdict} />
          </div>
          <EaseRing frictionScore={scored.frictionScore} showLabel />
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#0f172a]">
              {offer.accountName}
            </h1>
            <p className="text-[15px] leading-relaxed text-[#475569]">
              {offer.summary}
            </p>
          </div>

          <div className="sm:text-right shrink-0 tabular-nums">
            <p className="text-xs text-[#94a3b8]">True net</p>
            <p
              className={`text-3xl font-semibold tracking-tight ${
                scored.verdict === "Strong Yes" || scored.verdict === "Worth It"
                  ? "text-[#0d8a58]"
                  : "text-[#0f172a]"
              }`}
            >
              {formatCAD(breakdown.trueNetValue)}
            </p>
            <p className="text-xs text-[#94a3b8]">
              ~{formatCAD(scored.effectiveHourlyRate)}/hr · {scored.estimatedMinutes} min
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
          <a
            href={offer.promoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg bg-[#0f172a] px-3.5 py-2 font-medium text-white hover:bg-[#1e293b] transition-colors"
          >
            Official offer page
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          {offer.termsUrl && offer.termsUrl !== offer.promoUrl && (
            <a
              href={offer.termsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#475569] hover:text-[#0f172a] transition-colors"
            >
              Full terms
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          {offer.offerExpiresAt && (
            <span className="text-[#94a3b8]">Expires {offer.offerExpiresAt}</span>
          )}
          <span className="text-[#94a3b8] sm:ml-auto">
            Verified {offer.lastVerifiedAt.slice(0, 10)}
          </span>
        </div>
      </header>

      {/* The Math */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#0f172a]">The math</h2>

          {(offer.feeWaiverMinBalance !== null || breakdown.idleCashLocked > 0) && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
              <div className="flex items-center gap-1.5">
                <span>HISA rate</span>
                <div className="inline-flex rounded-lg bg-[#f1f5f9] p-0.5">
                  {HISA_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, hisaRate: opt.value }))}
                      className={`rounded-md px-2 py-0.5 text-[11px] cursor-pointer transition-colors ${
                        prefs.hisaRate === opt.value
                          ? "bg-white text-[#0f172a] font-medium shadow-2xs"
                          : "text-[#64748b] hover:text-[#0f172a]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {offer.feeWaiverMinBalance !== null && offer.monthlyFee > 0 && (
                <label className="inline-flex items-center gap-1.5 text-[#0f172a] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.avoidCashLockup}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, avoidCashLockup: e.target.checked }))
                    }
                    className="rounded accent-[#0f172a]"
                  />
                  <span>No cash lockup</span>
                </label>
              )}
            </div>
          )}
        </div>

        <div className="divide-y divide-[#eef1f6] border-t border-b border-[#e6eaf0] text-sm">
          <div className="flex items-baseline justify-between py-3">
            <span className="text-[#475569]">Headline bonus</span>
            <span className="font-medium text-[#0f172a] tabular-nums">
              {formatCAD(offer.headlineBonus)}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3">
            <span className="text-[#475569]">
              Monthly fees{" "}
              <span className="text-xs text-[#94a3b8]">
                (${offer.monthlyFee.toFixed(2)}/mo)
              </span>
            </span>
            <span className="text-[#475569] tabular-nums">
              {breakdown.totalFees > 0 ? `−${formatCAD(breakdown.totalFees)}` : "$0"}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3">
            <span className="text-[#475569]">
              Lost savings interest{" "}
              <span className="text-xs text-[#94a3b8]">
                ({formatCAD(breakdown.idleCashLocked)} idle at{" "}
                {(prefs.hisaRate * 100).toFixed(1)}%)
              </span>
            </span>
            <span className="text-[#475569] tabular-nums">
              {breakdown.opportunityCost > 0
                ? `−${formatCAD(breakdown.opportunityCost)}`
                : "$0"}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3.5 font-semibold">
            <span className="text-[#0f172a]">Net profit</span>
            <span className="text-[#0d8a58] tabular-nums">
              {formatCAD(breakdown.trueNetValue)}
            </span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[#475569]">
          {breakdown.strategyExplanation}
          {breakdown.alternativeDescription ? ` ${breakdown.alternativeDescription}` : ""}
          {offer.bonusNote ? ` ${offer.bonusNote}` : ""}
        </p>
      </section>

      {/* The Catch */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-[#0f172a]">The catch</h2>

        <ul className="space-y-3 border-t border-[#e6eaf0] pt-4">
          {scored.redFlags.map((flag, i) => (
            <li key={i} className="flex items-baseline gap-3 text-sm">
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                  flag.severity === "warning" ? "bg-[#0f172a]" : "bg-[#94a3b8]"
                }`}
              />
              <div>
                <span className="font-medium text-[#0f172a]">{flag.title}. </span>
                <span className="text-[#475569]">{flag.detail}</span>
              </div>
            </li>
          ))}

          {offer.finePrintGotchas.map((g, i) => (
            <li key={`fp-${i}`} className="flex items-baseline gap-3 text-sm">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#cbd5e1]" />
              <span className="text-[#475569]">{g}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Playbook */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-[#0f172a]">
            Steps to claim &amp; exit cleanly
          </h2>
          <span className="text-xs text-[#94a3b8]">Saved locally in your browser</span>
        </div>

        <ol className="divide-y divide-[#eef1f6] border-t border-b border-[#e6eaf0]">
          {scored.playbook.map((step) => {
            const done = Boolean(checkedSteps[step.stepNumber]);
            return (
              <li key={step.stepNumber}>
                <button
                  type="button"
                  onClick={() => toggleStep(step.stepNumber)}
                  className="w-full py-4 text-left flex items-start gap-3.5 hover:bg-[#f8fafc] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      done
                        ? "border-[#0d8a58] bg-[#0d8a58] text-white"
                        : "border-[#cbd5e1] bg-white"
                    }`}
                  >
                    {done && <Check className="h-3 w-3" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          done ? "line-through text-[#94a3b8]" : "text-[#0f172a]"
                        }`}
                      >
                        {step.title}
                      </span>
                      <span className="text-xs text-[#94a3b8]">{step.timing}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                      {step.detail}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>

        <CalendarDownloadButton scored={scored} />

        {/* Bottom Official Offer CTA */}
        <div className="flex flex-col gap-3 border-t border-[#e6eaf0] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#64748b]">
            Ready to apply? Confirm the live promo terms on {offer.institution}&apos;s site before submitting.
          </p>
          <div className="flex items-center gap-3 shrink-0">
            {offer.termsUrl && offer.termsUrl !== offer.promoUrl && (
              <a
                href={offer.termsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#475569] hover:text-[#0f172a]"
              >
                Terms
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href={offer.promoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0d8a58] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0a7248] transition-colors"
            >
              Open official {offer.institution} offer
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </section>
    </article>
  );
}
