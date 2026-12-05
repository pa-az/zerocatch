"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, SlidersHorizontal } from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { OfferCategory, RawOfferTerms, ScoredOffer, ScoringPreferences } from "@/lib/types";
import { FrictionText, VerdictText, formatCAD } from "./OfferBadges";

type SortKey = "net_desc" | "friction_asc" | "hourly_desc";

const CATEGORIES: Array<{ key: "all" | OfferCategory; label: string }> = [
  { key: "all", label: "All" },
  { key: "chequing", label: "Chequing" },
  { key: "brokerage", label: "Brokerage" },
  { key: "savings", label: "Savings" },
  { key: "bundle", label: "Bundles" },
];

const HISA_RATES = [
  { label: "2.5%", value: 0.025 },
  { label: "3.5%", value: 0.035 },
  { label: "4.5%", value: 0.045 },
];

function summarizeCatch(item: ScoredOffer): string {
  const { raw, breakdown, recommendedExitMonths } = item;
  const parts: string[] = [];

  if (raw.monthlyFee === 0) {
    parts.push("$0 fee");
  } else if (breakdown.strategy === "waive_with_balance" && breakdown.idleCashLocked > 0) {
    parts.push(`${formatCAD(breakdown.idleCashLocked)} balance waives fee`);
  } else {
    parts.push(`$${raw.monthlyFee.toFixed(2)}/mo fee`);
  }

  if (raw.minInvestedTransfer) {
    parts.push(`${formatCAD(raw.minInvestedTransfer)}+ transfer`);
  } else if (raw.requiresDirectDeposit) {
    parts.push(
      raw.directDepositMonths && raw.directDepositMonths > 1
        ? `${raw.directDepositMonths} mo direct deposit`
        : "Direct deposit"
    );
  } else if (raw.requiresBillOrPadCount > 0) {
    parts.push(`${raw.requiresBillOrPadCount} bill pays or PADs`);
  }

  if (raw.creditImpact === "hard") {
    parts.push("Hard credit check");
  } else if (recommendedExitMonths > 0) {
    parts.push(`${recommendedExitMonths} mo hold`);
  }

  return parts.join(" · ");
}

export function OfferRadar({ offers }: { offers: RawOfferTerms[] }) {
  const [prefs, setPrefs] = useState<ScoringPreferences>(DEFAULT_PREFERENCES);
  const [category, setCategory] = useState<"all" | OfferCategory>("all");
  const [sortBy, setSortBy] = useState<SortKey>("net_desc");
  const [showFilters, setShowFilters] = useState(false);

  const [lowFrictionOnly, setLowFrictionOnly] = useState(false);
  const [noHardCredit, setNoHardCredit] = useState(false);
  const [zeroMonthlyFee, setZeroMonthlyFee] = useState(false);
  const [noDirectDeposit, setNoDirectDeposit] = useState(false);

  const activeFilterCount =
    Number(lowFrictionOnly) +
    Number(noHardCredit) +
    Number(zeroMonthlyFee) +
    Number(noDirectDeposit) +
    Number(prefs.avoidCashLockup) +
    Number(prefs.hisaRate !== DEFAULT_PREFERENCES.hisaRate);

  const allScored = useMemo(
    () => offers.map((o) => scoreOffer(o, prefs)),
    [offers, prefs]
  );

  const filtered = useMemo(() => {
    const list = allScored.filter(({ raw, frictionScore }) => {
      if (category !== "all" && raw.category !== category) return false;
      if (lowFrictionOnly && frictionScore > 48) return false;
      if (noHardCredit && raw.creditImpact === "hard") return false;
      if (zeroMonthlyFee && raw.monthlyFee > 0) return false;
      if (noDirectDeposit && raw.requiresDirectDeposit) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "friction_asc") {
        return a.frictionScore - b.frictionScore || b.breakdown.trueNetValue - a.breakdown.trueNetValue;
      }
      if (sortBy === "hourly_desc") {
        return b.effectiveHourlyRate - a.effectiveHourlyRate;
      }
      return b.breakdown.trueNetValue - a.breakdown.trueNetValue;
    });
  }, [allScored, category, lowFrictionOnly, noHardCredit, zeroMonthlyFee, noDirectDeposit, sortBy]);

  return (
    <section id="radar" className="space-y-4">
      {/* Minimal Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ebebee] pb-3">
        <div className="flex items-center gap-5 overflow-x-auto">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className={`relative pb-3 -mb-3.25 text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                category === c.key
                  ? "font-semibold text-[#111113] border-b-[1.5px] border-[#111113]"
                  : "text-[#68686f] hover:text-[#111113]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-[13px]">
          <select
            aria-label="Sort offers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="bg-transparent text-[13px] text-[#68686f] hover:text-[#111113] focus:outline-none cursor-pointer"
          >
            <option value="net_desc">Highest net</option>
            <option value="friction_asc">Lowest catch</option>
            <option value="hourly_desc">Best $/hour</option>
          </select>

          <span className="text-[#ebebee]">|</span>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1.5 text-[13px] transition-colors cursor-pointer ${
              showFilters || activeFilterCount > 0
                ? "font-medium text-[#111113]"
                : "text-[#68686f] hover:text-[#111113]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="text-[11px] text-[#157a47] tabular-nums">
                ({activeFilterCount})
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Filter & Math Drawer */}
      {showFilters && (
        <div className="flex flex-col gap-3 rounded-xl bg-[#f7f7f8] p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <ToggleButton
              active={lowFrictionOnly}
              onClick={() => setLowFrictionOnly((v) => !v)}
              label="Low catch only"
            />
            <ToggleButton
              active={noHardCredit}
              onClick={() => setNoHardCredit((v) => !v)}
              label="No credit check"
            />
            <ToggleButton
              active={zeroMonthlyFee}
              onClick={() => setZeroMonthlyFee((v) => !v)}
              label="$0 fee"
            />
            <ToggleButton
              active={noDirectDeposit}
              onClick={() => setNoDirectDeposit((v) => !v)}
              label="No direct deposit"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[#68686f]">
            <div className="flex items-center gap-1.5">
              <span>HISA rate</span>
              <div className="inline-flex rounded-lg bg-white p-0.5 border border-[#ebebee]">
                {HISA_RATES.map((rate) => (
                  <button
                    key={rate.value}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, hisaRate: rate.value }))}
                    className={`rounded-md px-2 py-0.5 text-[11px] cursor-pointer transition-colors ${
                      prefs.hisaRate === rate.value
                        ? "bg-[#111113] text-white font-medium"
                        : "text-[#68686f] hover:text-[#111113]"
                    }`}
                  >
                    {rate.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-1.5 text-[#111113] cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.avoidCashLockup}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, avoidCashLockup: e.target.checked }))
                }
                className="rounded accent-[#111113]"
              />
              <span>No cash lockup</span>
            </label>
          </div>
        </div>
      )}

      {/* Clean Ledger */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-sm text-[#68686f]">No offers match those filters.</p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setLowFrictionOnly(false);
              setNoHardCredit(false);
              setZeroMonthlyFee(false);
              setNoDirectDeposit(false);
            }}
            className="mt-3 text-xs font-medium text-[#111113] underline underline-offset-4 cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div>
          {/* Subtle Header Row (desktop) */}
          <div className="hidden sm:grid sm:grid-cols-[1fr_130px_120px_20px] items-center gap-4 px-3 pb-2 text-[11px] font-medium text-[#9a9aa2]">
            <span>Offer</span>
            <span>Strings</span>
            <span className="text-right">True net</span>
            <span />
          </div>

          <div className="divide-y divide-[#ebebee] border-t border-b border-[#ebebee]">
            {filtered.map((item) => {
              const { raw, breakdown } = item;
              const isStrong = item.verdict === "Strong Yes" || item.verdict === "Worth It";
              const isSkip = item.verdict === "Skip";

              return (
                <Link
                  key={raw.id}
                  href={`/offers/${raw.slug}`}
                  className="group grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_130px_120px_20px] items-center gap-x-4 gap-y-1 px-3 py-4 -mx-3 rounded-xl hover:bg-[#f7f7f8] transition-colors"
                >
                  {/* Institution & concise terms */}
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-[15px] font-semibold tracking-tight text-[#111113]">
                        {raw.institution}
                      </span>
                      <span className="text-[13px] text-[#68686f] truncate">
                        {raw.accountName}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#9a9aa2] truncate">
                      {summarizeCatch(item)}
                    </p>
                  </div>

                  {/* Strings / Verdict (desktop column) */}
                  <div className="hidden sm:flex flex-col items-start">
                    <VerdictText verdict={item.verdict} />
                    <FrictionText label={item.frictionLabel} />
                  </div>

                  {/* Net Value */}
                  <div className="text-right tabular-nums">
                    <div
                      className={`text-[17px] font-semibold tracking-tight ${
                        isStrong
                          ? "text-[#157a47]"
                          : isSkip
                            ? "text-[#9a9aa2]"
                            : "text-[#111113]"
                      }`}
                    >
                      {formatCAD(breakdown.trueNetValue)}
                    </div>
                    <div className="text-[11px] text-[#9a9aa2]">
                      {breakdown.totalCost > 0
                        ? `${formatCAD(raw.headlineBonus)} − ${formatCAD(breakdown.totalCost)}`
                        : `${formatCAD(raw.headlineBonus)} · no cost`}
                    </div>
                  </div>

                  {/* Chevron */}
                  <ChevronRight className="hidden sm:block h-4 w-4 text-[#c4c4cc] group-hover:text-[#111113] group-hover:translate-x-0.5 transition-all" />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function ToggleButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-2.5 py-1 text-xs transition-colors cursor-pointer ${
        active
          ? "bg-[#111113] text-white font-medium"
          : "bg-white text-[#68686f] border border-[#ebebee] hover:text-[#111113]"
      }`}
    >
      {label}
    </button>
  );
}
