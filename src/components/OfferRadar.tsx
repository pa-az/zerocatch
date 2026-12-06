"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Landmark, SlidersHorizontal } from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { OfferCategory, RawOfferTerms, ScoredOffer, ScoringPreferences } from "@/lib/types";
import { FrictionText, VerdictText, formatCAD } from "./OfferBadges";

type SortKey = "net_desc" | "friction_asc" | "hourly_desc";

const MY_BANKS_STORAGE_KEY = "zerocatch-my-banks:v1";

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

function cleanAccountName(institution: string, accountName: string): string {
  const firstWord = institution.split(" ")[0];
  const escapedFull = institution.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const escapedFirst = firstWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return accountName
    .replace(new RegExp(`^${escapedFull}\\s+`, "i"), "")
    .replace(new RegExp(`^${escapedFirst}\\s+`, "i"), "")
    .trim();
}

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
  const [openDrawer, setOpenDrawer] = useState<"none" | "filters" | "banks">("none");

  const [lowFrictionOnly, setLowFrictionOnly] = useState(false);
  const [noHardCredit, setNoHardCredit] = useState(false);
  const [zeroMonthlyFee, setZeroMonthlyFee] = useState(false);
  const [noDirectDeposit, setNoDirectDeposit] = useState(false);

  const [myBanks, setMyBanks] = useState<string[]>([]);
  const [showIneligible, setShowIneligible] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(MY_BANKS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setMyBanks(parsed.filter((v): v is string => typeof v === "string"));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function updateMyBanks(next: string[]) {
    setMyBanks(next);
    try {
      localStorage.setItem(MY_BANKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }

  function toggleBank(institution: string) {
    if (myBanks.includes(institution)) {
      updateMyBanks(myBanks.filter((b) => b !== institution));
    } else {
      updateMyBanks([...myBanks, institution]);
    }
  }

  const allInstitutions = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of offers) {
      if (!map.has(o.institution)) map.set(o.institution, o.institutionColor);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, color]) => ({ name, color }));
  }, [offers]);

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

  const { visible, hiddenByBanksCount } = useMemo(() => {
    let hiddenCount = 0;

    const matching = allScored.filter(({ raw, frictionScore }) => {
      if (category !== "all" && raw.category !== category) return false;
      if (lowFrictionOnly && frictionScore > 48) return false;
      if (noHardCredit && raw.creditImpact === "hard") return false;
      if (zeroMonthlyFee && raw.monthlyFee > 0) return false;
      if (noDirectDeposit && raw.requiresDirectDeposit) return false;

      const isIneligible = raw.newCustomersOnly && myBanks.includes(raw.institution);
      if (isIneligible && !showIneligible) {
        hiddenCount += 1;
        return false;
      }
      return true;
    });

    const sorted = [...matching].sort((a, b) => {
      const aIneligible = a.raw.newCustomersOnly && myBanks.includes(a.raw.institution);
      const bIneligible = b.raw.newCustomersOnly && myBanks.includes(b.raw.institution);
      if (aIneligible !== bIneligible) return aIneligible ? 1 : -1;

      if (sortBy === "friction_asc") {
        return a.frictionScore - b.frictionScore || b.breakdown.trueNetValue - a.breakdown.trueNetValue;
      }
      if (sortBy === "hourly_desc") {
        return b.effectiveHourlyRate - a.effectiveHourlyRate;
      }
      return b.breakdown.trueNetValue - a.breakdown.trueNetValue;
    });

    return { visible: sorted, hiddenByBanksCount: hiddenCount };
  }, [
    allScored,
    category,
    lowFrictionOnly,
    noHardCredit,
    zeroMonthlyFee,
    noDirectDeposit,
    myBanks,
    showIneligible,
    sortBy,
  ]);

  return (
    <section id="radar" className="space-y-4">
      {/* Sleek Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-xl bg-[#eef1f6] p-1 overflow-x-auto">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setCategory(c.key)}
              className={`rounded-lg px-3 py-1.5 text-xs transition-all cursor-pointer whitespace-nowrap ${
                category === c.key
                  ? "bg-white font-semibold text-[#0f172a] shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
                  : "text-[#475569] hover:text-[#0f172a]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Sort offers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-lg border border-[#e2e7ef] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:border-[#cbd5e1] focus:outline-none cursor-pointer"
          >
            <option value="net_desc">Highest net</option>
            <option value="friction_asc">Lowest catch</option>
            <option value="hourly_desc">Best $/hour</option>
          </select>

          <button
            type="button"
            onClick={() => setOpenDrawer((d) => (d === "banks" ? "none" : "banks"))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              openDrawer === "banks" || myBanks.length > 0
                ? "border-[#0f172a] bg-[#0f172a] text-white"
                : "border-[#e2e7ef] bg-white text-[#334155] hover:border-[#cbd5e1]"
            }`}
          >
            <Landmark className="h-3.5 w-3.5" />
            <span>My banks</span>
            {myBanks.length > 0 && (
              <span className="tabular-nums opacity-85">({myBanks.length})</span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setOpenDrawer((d) => (d === "filters" ? "none" : "filters"))}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              openDrawer === "filters" || activeFilterCount > 0
                ? "border-[#0f172a] bg-[#0f172a] text-white"
                : "border-[#e2e7ef] bg-white text-[#334155] hover:border-[#cbd5e1]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="tabular-nums opacity-85">({activeFilterCount})</span>
            )}
          </button>
        </div>
      </div>

      {/* Collapsible "My Banks" Eligibility Drawer (saved in browser localStorage) */}
      {openDrawer === "banks" && (
        <div className="space-y-3 rounded-2xl border border-[#e6eaf0] bg-white p-4 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="font-semibold text-[#0f172a]">
                Banks you already use (or closed recently)
              </p>
              <p className="mt-0.5 text-[#64748b]">
                New-customer-only bonuses from checked institutions are hidden. Offers open to existing clients stay visible.
              </p>
            </div>
            <span className="text-[11px] text-[#94a3b8]">Saved locally in your browser</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {allInstitutions.map((inst) => {
              const selected = myBanks.includes(inst.name);
              return (
                <button
                  key={inst.name}
                  type="button"
                  onClick={() => toggleBank(inst.name)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#0f172a] text-white font-medium"
                      : "bg-[#f8fafc] text-[#334155] border border-[#e6eaf0] hover:border-[#cbd5e1]"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: selected ? "#34d399" : inst.color }}
                  />
                  <span>{inst.name}</span>
                </button>
              );
            })}
          </div>

          {myBanks.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eef1f6] pt-2.5">
              <label className="inline-flex items-center gap-1.5 text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showIneligible}
                  onChange={(e) => setShowIneligible(e.target.checked)}
                  className="rounded accent-[#0f172a]"
                />
                <span>Show ineligible offers dimmed instead of hiding</span>
              </label>

              <button
                type="button"
                onClick={() => updateMyBanks([])}
                className="text-xs text-[#64748b] hover:text-[#0f172a] underline underline-offset-4 cursor-pointer"
              >
                Clear banks
              </button>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Filter & Math Drawer */}
      {openDrawer === "filters" && (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#e6eaf0] bg-white p-4 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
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

          <div className="flex flex-wrap items-center gap-3 text-[#475569]">
            <div className="flex items-center gap-1.5">
              <span>HISA rate</span>
              <div className="inline-flex rounded-lg bg-[#f1f5f9] p-0.5">
                {HISA_RATES.map((rate) => (
                  <button
                    key={rate.value}
                    type="button"
                    onClick={() => setPrefs((p) => ({ ...p, hisaRate: rate.value }))}
                    className={`rounded-md px-2 py-0.5 text-[11px] cursor-pointer transition-colors ${
                      prefs.hisaRate === rate.value
                        ? "bg-white text-[#0f172a] font-semibold shadow-2xs"
                        : "text-[#64748b] hover:text-[#0f172a]"
                    }`}
                  >
                    {rate.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-1.5 text-[#0f172a] font-medium cursor-pointer">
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
          </div>
        </div>
      )}

      {/* Elevated Crisp Ledger with Subtle Alternating Row Tints */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-[#e6eaf0] bg-white py-16 text-center">
          <p className="text-sm text-[#475569]">No eligible offers match those filters.</p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setLowFrictionOnly(false);
              setNoHardCredit(false);
              setZeroMonthlyFee(false);
              setNoDirectDeposit(false);
              setShowIneligible(true);
            }}
            className="mt-3 text-xs font-medium text-[#0f172a] underline underline-offset-4 cursor-pointer"
          >
            Show all offers
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e6eaf0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          {/* Column Header */}
          <div className="hidden md:grid md:grid-cols-[1fr_132px_124px_20px] items-center gap-4 border-b border-[#e6eaf0] bg-[#f8fafc] px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-[#94a3b8]">
            <span>Offer</span>
            <span>Strings</span>
            <span className="text-right">True net</span>
            <span />
          </div>

          <div className="divide-y divide-[#edf0f5]">
            {visible.map((item, idx) => {
              const { raw, breakdown } = item;
              const isIneligible = raw.newCustomersOnly && myBanks.includes(raw.institution);
              const isStrong = !isIneligible && (item.verdict === "Strong Yes" || item.verdict === "Worth It");
              const isSkip = item.verdict === "Skip" || isIneligible;
              const shortAccount = cleanAccountName(raw.institution, raw.accountName);

              return (
                <Link
                  key={raw.id}
                  href={`/offers/${raw.slug}`}
                  className={`group grid grid-cols-[1fr_auto] md:grid-cols-[1fr_132px_124px_20px] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-[#eef4f2]/70 ${
                    idx % 2 === 1 ? "bg-[#f8fafc]/85" : "bg-white"
                  } ${isIneligible ? "opacity-55" : ""}`}
                >
                  {/* Institution & concise terms */}
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="mt-[7px] h-2 w-2 shrink-0 rounded-full opacity-80"
                      style={{ backgroundColor: raw.institutionColor }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-[15px] font-semibold tracking-tight text-[#0f172a] group-hover:text-[#0d8a58] transition-colors">
                          {raw.institution}
                        </span>
                        <span className="text-[13px] text-[#64748b] truncate">
                          {shortAccount}
                        </span>
                        {isIneligible && (
                          <span className="text-[11px] font-medium text-[#94a3b8]">
                            · Existing client
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748b] truncate">
                        {summarizeCatch(item)}
                      </p>
                      <div className="mt-1 flex items-center gap-2 md:hidden">
                        <VerdictText verdict={item.verdict} />
                        <span className="text-[#cbd5e1]">·</span>
                        <FrictionText label={item.frictionLabel} />
                      </div>
                    </div>
                  </div>

                  {/* Strings / Verdict (md+ column) */}
                  <div className="hidden md:flex flex-col items-start">
                    <VerdictText verdict={item.verdict} />
                    <FrictionText label={item.frictionLabel} />
                  </div>

                  {/* Net Value */}
                  <div className="text-right tabular-nums">
                    <div
                      className={`text-[18px] font-semibold tracking-tight ${
                        isStrong
                          ? "text-[#0d8a58]"
                          : isSkip
                            ? "text-[#94a3b8]"
                            : "text-[#0f172a]"
                      }`}
                    >
                      {formatCAD(breakdown.trueNetValue)}
                    </div>
                    <div className="text-[11px] text-[#94a3b8]">
                      {breakdown.totalCost > 0
                        ? `${formatCAD(raw.headlineBonus)} − ${formatCAD(breakdown.totalCost)}`
                        : `${formatCAD(raw.headlineBonus)} · no cost`}
                    </div>
                  </div>

                  {/* Chevron */}
                  <ChevronRight className="hidden md:block h-4 w-4 text-[#cbd5e1] group-hover:text-[#0f172a] group-hover:translate-x-0.5 transition-all" />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Quiet notice when offers are hidden by My Banks */}
      {hiddenByBanksCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#64748b]">
          <span>
            {hiddenByBanksCount} new-customer{" "}
            {hiddenByBanksCount === 1 ? "offer" : "offers"} hidden based on your banks.
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowIneligible(true)}
              className="font-medium text-[#0f172a] hover:underline underline-offset-4 cursor-pointer"
            >
              Show dimmed
            </button>
            <button
              type="button"
              onClick={() => setOpenDrawer("banks")}
              className="text-[#64748b] hover:text-[#0f172a] cursor-pointer"
            >
              Edit banks
            </button>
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
          ? "bg-[#0f172a] text-white font-medium"
          : "bg-[#f8fafc] text-[#475569] border border-[#e6eaf0] hover:text-[#0f172a]"
      }`}
    >
      {label}
    </button>
  );
}
