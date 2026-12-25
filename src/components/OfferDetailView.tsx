"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { RawOfferTerms, ScoringPreferences } from "@/lib/types";
import {
  CreditImpactBadge,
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
    <article className="space-y-7 sm:space-y-9 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-8">
      {/* Header */}
      <header className="space-y-5 border-b border-[var(--border)] pb-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <InstitutionMonogram institution={offer.institution} />
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-secondary)]">
              <span className="font-semibold text-[var(--ink)]">{offer.institution}</span>
              <span>·</span>
              <span>{categoryLabel(offer.category)}</span>
              <span>·</span>
              <VerdictText verdict={scored.verdict} />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <CreditImpactBadge impact={offer.creditImpact} />
            <EaseRing frictionScore={scored.frictionScore} showLabel />
          </div>
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              {offer.accountName}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold leading-tight tracking-tight text-[var(--ink)]">
              {offer.title}
            </h1>
            <p className="text-[15px] leading-relaxed text-[var(--ink-secondary)]">
              {offer.summary}
            </p>
          </div>

          <div className="sm:text-right shrink-0">
            <p className="text-xs font-medium text-[var(--ink-muted)]">True net</p>
            <p
              className={`font-mono-num text-4xl font-bold leading-none tracking-tight mt-1 ${
                scored.verdict === "Strong Yes" || scored.verdict === "Worth It"
                  ? "text-[var(--accent)]"
                  : "text-[var(--ink)]"
              }`}
            >
              {formatCAD(breakdown.trueNetValue)}
            </p>
            <p className="mt-1.5 font-mono-num text-xs text-[var(--ink-muted)]">
              ~{formatCAD(scored.effectiveHourlyRate)}/hr · {scored.estimatedMinutes} min
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 text-xs">
          <a
            href={offer.promoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-1 rounded-lg bg-[var(--btn-bg)] px-4 py-2.5 sm:py-2 font-semibold text-[var(--btn-ink)] hover:bg-[var(--btn-hover)] transition-colors"
          >
            Official offer page
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          {offer.termsUrl && offer.termsUrl !== offer.promoUrl && (
            <a
              href={offer.termsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
            >
              Full terms
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          {offer.offerExpiresAt && (
            <span className="font-mono-num text-xs text-[var(--ink-muted)]">
              Expires {offer.offerExpiresAt}
            </span>
          )}
          <span className="font-mono-num text-xs text-[var(--ink-muted)] sm:ml-auto">
            Verified {offer.lastVerifiedAt.slice(0, 10)}
          </span>
        </div>
      </header>

      {/* The Math */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            The math
          </h2>

          {(offer.feeWaiverMinBalance !== null || breakdown.idleCashLocked > 0) && (
            <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]">
              <div className="flex items-center gap-1.5">
                <span>HISA rate</span>
                <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--pill-bg)] p-0.5">
                  {HISA_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPrefs((p) => ({ ...p, hisaRate: opt.value }))}
                      className={`rounded-md px-2 py-0.5 font-mono-num text-[11px] font-medium cursor-pointer transition-colors ${
                        prefs.hisaRate === opt.value
                          ? "bg-[var(--btn-bg)] text-[var(--btn-ink)]"
                          : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {offer.feeWaiverMinBalance !== null && offer.monthlyFee > 0 && (
                <label className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prefs.avoidCashLockup}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, avoidCashLockup: e.target.checked }))
                    }
                    className="rounded accent-[var(--accent)]"
                  />
                  <span>No cash lockup</span>
                </label>
              )}
            </div>
          )}
        </div>

        <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-sm">
          <div className="flex items-baseline justify-between py-3">
            <span className="text-[var(--ink-secondary)]">Headline bonus</span>
            <span className="font-mono-num font-semibold text-[var(--ink)]">
              {formatCAD(offer.headlineBonus)}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3">
            <span className="text-[var(--ink-secondary)]">
              Monthly fees{" "}
              <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                (${offer.monthlyFee.toFixed(2)}/mo)
              </span>
            </span>
            <span className="font-mono-num text-[var(--ink-secondary)]">
              {breakdown.totalFees > 0 ? `−${formatCAD(breakdown.totalFees)}` : "$0"}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3">
            <span className="text-[var(--ink-secondary)]">
              Lost savings interest{" "}
              <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                ({formatCAD(breakdown.idleCashLocked)} idle at{" "}
                {(prefs.hisaRate * 100).toFixed(1)}%)
              </span>
            </span>
            <span className="font-mono-num text-[var(--ink-secondary)]">
              {breakdown.opportunityCost > 0
                ? `−${formatCAD(breakdown.opportunityCost)}`
                : "$0"}
            </span>
          </div>

          <div className="flex items-baseline justify-between py-3.5 font-semibold">
            <span className="text-[var(--ink)]">Net profit</span>
            <span className="font-mono-num text-[var(--accent)]">
              {formatCAD(breakdown.trueNetValue)}
            </span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
          {breakdown.strategyExplanation}
          {breakdown.alternativeDescription ? ` ${breakdown.alternativeDescription}` : ""}
          {offer.bonusNote ? ` ${offer.bonusNote}` : ""}
        </p>
      </section>

      {/* The Catch */}
      <section className="space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
          The catch
        </h2>

        <ul className="space-y-3 border-t border-[var(--border)] pt-4">
          {scored.redFlags.map((flag, i) => (
            <li key={i} className="flex items-baseline gap-3 text-sm">
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                  flag.severity === "warning" ? "bg-[var(--accent)]" : "bg-[var(--ink-muted)]"
                }`}
              />
              <div>
                <span className="font-semibold text-[var(--ink)]">{flag.title}. </span>
                <span className="text-[var(--ink-secondary)]">{flag.detail}</span>
              </div>
            </li>
          ))}

          {offer.finePrintGotchas.map((g, i) => (
            <li key={`fp-${i}`} className="flex items-baseline gap-3 text-sm">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--border-strong)]" />
              <span className="text-[var(--ink-secondary)]">{g}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Playbook */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            Steps to claim &amp; exit cleanly
          </h2>
          <span className="text-xs text-[var(--ink-muted)]">Saved locally</span>
        </div>

        <ol className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
          {scored.playbook.map((step) => {
            const done = Boolean(checkedSteps[step.stepNumber]);
            return (
              <li key={step.stepNumber}>
                <button
                  type="button"
                  onClick={() => toggleStep(step.stepNumber)}
                  className="w-full py-4 text-left flex items-start gap-3.5 hover:bg-[var(--surface-hover)] -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      done
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "border-[var(--border-strong)] bg-[var(--surface)]"
                    }`}
                  >
                    {done && <Check className="h-3 w-3" />}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          done ? "line-through text-[var(--ink-muted)]" : "text-[var(--ink)]"
                        }`}
                      >
                        {step.title}
                      </span>
                      <span className="font-mono-num text-xs text-[var(--ink-muted)]">
                        {step.timing}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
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
        <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--ink-secondary)]">
            Ready to apply? Confirm the live promo terms on {offer.institution}&apos;s site first.
          </p>
          <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-3 shrink-0">
            {offer.termsUrl && offer.termsUrl !== offer.promoUrl && (
              <a
                href={offer.termsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)]"
              >
                Terms
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            <a
              href={offer.promoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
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
