"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { RawOfferTerms, ScoringPreferences } from "@/lib/types";
import {
  EaseRing,
  InstitutionMonogram,
  VerdictText,
  categoryLabel,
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
    <article className="space-y-9 rounded-2xl border border-[#e3dfd6] bg-[#fdfcf9] p-6 sm:p-8">
      {/* Header */}
      <header className="space-y-5 border-b border-[#e3dfd6] pb-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <InstitutionMonogram
              institution={offer.institution}
              color={offer.institutionColor}
            />
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534e]">
              <span className="font-semibold text-[#141413]">{offer.institution}</span>
              <span>·</span>
              <span>{categoryLabel(offer.category)}</span>
              <span>·</span>
              <VerdictText verdict={scored.verdict} />
            </div>
          </div>
          <EaseRing frictionScore={scored.frictionScore} showLabel />
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 max-w-xl">
            <h1 className="font-serif-display text-3xl sm:text-4xl leading-[1.08] tracking-tight text-[#141413]">
              {offer.accountName}
            </h1>
            <p className="text-[15px] leading-relaxed text-[#57534e]">
              {offer.summary}
            </p>
          </div>

          <div className="sm:text-right shrink-0">
            <p className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#8c867c]">
              True net
            </p>
            <p
              className={`font-serif-display text-5xl leading-none tracking-tight mt-1 ${
                scored.verdict === "Strong Yes" || scored.verdict === "Worth It"
                  ? "text-[#0d6e46]"
                  : "text-[#141413]"
              }`}
            >
              {formatCAD(breakdown.trueNetValue)}
            </p>
            <p className="mt-1 font-mono-num text-[11px] text-[#8c867c]">
              ~{formatCAD(scored.effectiveHourlyRate)}/hr · {scored.estimatedMinutes} min
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
          <a
            href={offer.promoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-[#141413] px-4 py-2 font-medium text-[#fdfcf9] hover:bg-[#2a2926] transition-colors"
          >
            Official offer page
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          {offer.termsUrl && offer.termsUrl !== offer.promoUrl && (
            <a
              href={offer.termsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#57534e] hover:text-[#141413] transition-colors"
            >
              Full terms
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          {offer.offerExpiresAt && (
            <span className="font-mono-num text-[11px] text-[#8c867c]">
              Expires {offer.offerExpiresAt}
            </span>
          )}
          <span className="font-mono-num text-[11px] text-[#8c867c] sm:ml-auto">
            Verified {offer.lastVerifiedAt.slice(0, 10)}
          </span>
        </div>
      </header>

      {/* The Math */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#8c867c]">
            The math
          </h2>

          {(offer.feeWaiverMinBalance !== null || breakdown.idleCashLocked > 0) && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#57534e]">
              <div className="flex items-center gap-1.5">
                <span>HISA rate</span>
                <div className="inline-flex rounded-full bg-[#f0ece3] p-0.5">
                  {HISA_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, hisaRate: opt.value }))}
                      className={`rounded-full px-2.5 py-0.5 font-mono-num text-[11px] cursor-pointer transition-colors ${
                        prefs.hisaRate === opt.value
                          ? "bg-[#141413] text-[#fdfcf9] font-medium"
                          : "text-[#57534e] hover:text-[#141413]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {offer.feeWaiverMinBalance !== null && offer.monthlyFee > 0 && (
                <label className="inline-flex items-center gap-1.5 text-[#141413] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.avoidCashLockup}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, avoidCashLockup: e.target.checked }))
                    }
                    className="rounded accent-[#141413]"
                  />
                  <span>No cash lockup</span>
                </label>
              )}
            </div>
          )}
        </div>

        <div className="divide-y divide-[#ece8de] border-t border-b border-[#e3dfd6] text-sm">
          <div className="flex items-baseline justify-between py-3">
            <span className="text-[#57534e]">Headline bonus</span>
            <span className="font-mono-num font-medium text-[#141413]">
              {formatCAD(offer.headlineBonus)}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3">
            <span className="text-[#57534e]">
              Monthly fees{" "}
              <span className="font-mono-num text-xs text-[#8c867c]">
                (${offer.monthlyFee.toFixed(2)}/mo)
              </span>
            </span>
            <span className="font-mono-num text-[#57534e]">
              {breakdown.totalFees > 0 ? `−${formatCAD(breakdown.totalFees)}` : "$0"}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3">
            <span className="text-[#57534e]">
              Lost savings interest{" "}
              <span className="font-mono-num text-xs text-[#8c867c]">
                ({formatCAD(breakdown.idleCashLocked)} idle at{" "}
                {(prefs.hisaRate * 100).toFixed(1)}%)
              </span>
            </span>
            <span className="font-mono-num text-[#57534e]">
              {breakdown.opportunityCost > 0
                ? `−${formatCAD(breakdown.opportunityCost)}`
                : "$0"}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3.5 font-semibold">
            <span className="text-[#141413]">Net profit</span>
            <span className="font-mono-num text-[#0d6e46]">
              {formatCAD(breakdown.trueNetValue)}
            </span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[#57534e]">
          {breakdown.strategyExplanation}
          {breakdown.alternativeDescription ? ` ${breakdown.alternativeDescription}` : ""}
          {offer.bonusNote ? ` ${offer.bonusNote}` : ""}
        </p>
      </section>

      {/* The Catch */}
      <section className="space-y-4">
        <h2 className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#8c867c]">
          The catch
        </h2>

        <ul className="space-y-3 border-t border-[#e3dfd6] pt-4">
          {scored.redFlags.map((flag, i) => (
            <li key={i} className="flex items-baseline gap-3 text-sm">
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                  flag.severity === "warning" ? "bg-[#141413]" : "bg-[#8c867c]"
                }`}
              />
              <div>
                <span className="font-medium text-[#141413]">{flag.title}. </span>
                <span className="text-[#57534e]">{flag.detail}</span>
              </div>
            </li>
          ))}

          {offer.finePrintGotchas.map((g, i) => (
            <li key={`fp-${i}`} className="flex items-baseline gap-3 text-sm">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#cfc9bc]" />
              <span className="text-[#57534e]">{g}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Playbook */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#8c867c]">
            Steps to claim &amp; exit cleanly
          </h2>
          <span className="text-xs text-[#8c867c]">Saved locally</span>
        </div>

        <ol className="divide-y divide-[#ece8de] border-t border-b border-[#e3dfd6]">
          {scored.playbook.map((step) => {
            const done = Boolean(checkedSteps[step.stepNumber]);
            return (
              <li key={step.stepNumber}>
                <button
                  type="button"
                  onClick={() => toggleStep(step.stepNumber)}
                  className="w-full py-4 text-left flex items-start gap-3.5 hover:bg-[#f6f4ef]/70 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      done
                        ? "border-[#0d6e46] bg-[#0d6e46] text-[#fdfcf9]"
                        : "border-[#cfc9bc] bg-[#fdfcf9]"
                    }`}
                  >
                    {done && <Check className="h-3 w-3" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          done ? "line-through text-[#8c867c]" : "text-[#141413]"
                        }`}
                      >
                        {step.title}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#8c867c]">
                        {step.timing}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#57534e]">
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
        <div className="flex flex-col gap-3 border-t border-[#e3dfd6] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#57534e]">
            Ready to apply? Confirm the live promo terms on {offer.institution}&apos;s site first.
          </p>
          <div className="flex items-center gap-3 shrink-0">
            {offer.termsUrl && offer.termsUrl !== offer.promoUrl && (
              <a
                href={offer.termsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#57534e] hover:text-[#141413]"
              >
                Terms
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href={offer.promoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0d6e46] px-4 py-2.5 text-xs font-medium text-[#fdfcf9] hover:bg-[#095737] transition-colors"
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
