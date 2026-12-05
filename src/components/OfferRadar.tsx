"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Filter,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { OfferCategory, RawOfferTerms, ScoringPreferences } from "@/lib/types";
import {
  CategoryPill,
  FrictionMeter,
  VerdictBadge,
  VerificationBadge,
  formatCAD,
} from "./OfferBadges";

type SortKey = "net_desc" | "friction_asc" | "hourly_desc" | "expiry_asc";

const CATEGORIES: Array<{ key: "all" | OfferCategory; label: string }> = [
  { key: "all", label: "All Offers" },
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

export function OfferRadar({
  offers,
  generatedAt,
}: {
  offers: RawOfferTerms[];
  generatedAt: string;
}) {
  const [prefs, setPrefs] = useState<ScoringPreferences>(DEFAULT_PREFERENCES);
  const [category, setCategory] = useState<"all" | OfferCategory>("all");
  const [sortBy, setSortBy] = useState<SortKey>("net_desc");
  const [noHardCredit, setNoHardCredit] = useState(false);
  const [noDirectDeposit, setNoDirectDeposit] = useState(false);
  const [zeroMonthlyFee, setZeroMonthlyFee] = useState(false);
  const [lowFrictionOnly, setLowFrictionOnly] = useState(false);

  const allScored = useMemo(
    () => offers.map((o) => scoreOffer(o, prefs)),
    [offers, prefs]
  );

  const filtered = useMemo(() => {
    const list = allScored.filter(({ raw, frictionScore }) => {
      if (category !== "all" && raw.category !== category) return false;
      if (noHardCredit && raw.creditImpact === "hard") return false;
      if (noDirectDeposit && raw.requiresDirectDeposit) return false;
      if (zeroMonthlyFee && raw.monthlyFee > 0) return false;
      if (lowFrictionOnly && frictionScore > 48) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "friction_asc") {
        return a.frictionScore - b.frictionScore || b.breakdown.trueNetValue - a.breakdown.trueNetValue;
      }
      if (sortBy === "hourly_desc") {
        return b.effectiveHourlyRate - a.effectiveHourlyRate;
      }
      if (sortBy === "expiry_asc") {
        const da = a.raw.offerExpiresAt ?? "9999-12-31";
        const db = b.raw.offerExpiresAt ?? "9999-12-31";
        return da.localeCompare(db);
      }
      return b.breakdown.trueNetValue - a.breakdown.trueNetValue;
    });
  }, [allScored, category, noHardCredit, noDirectDeposit, zeroMonthlyFee, lowFrictionOnly, sortBy]);

  const worthItOffers = useMemo(
    () => allScored.filter((o) => o.verdict === "Strong Yes" || o.verdict === "Worth It"),
    [allScored]
  );
  const totalNetAvailable = useMemo(
    () => worthItOffers.reduce((sum, o) => sum + Math.max(0, o.breakdown.trueNetValue), 0),
    [worthItOffers]
  );
  const easiestWin = useMemo(() => {
    return [...worthItOffers].sort(
      (a, b) => a.frictionScore - b.frictionScore || b.breakdown.trueNetValue - a.breakdown.trueNetValue
    )[0];
  }, [worthItOffers]);

  return (
    <section id="radar" className="space-y-6">
      {/* Live Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4">
          <p className="text-xs font-medium text-emerald-800">
            Net Cash on the Table (Worth-It Offers)
          </p>
          <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-emerald-950 tabular-nums">
            {formatCAD(totalNetAvailable)}
          </p>
          <p className="mt-0.5 text-xs text-emerald-800/80">
            Across {worthItOffers.length} of {allScored.length} tracked Canadian offers
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Lowest-Strings Win Right Now</p>
          {easiestWin ? (
            <>
              <p className="mt-1 text-lg font-bold text-zinc-950 truncate">
                {easiestWin.raw.institution} · {formatCAD(easiestWin.breakdown.trueNetValue)} net
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">
                {easiestWin.frictionLabel} friction ({easiestWin.frictionScore}/100) · ~
                {easiestWin.estimatedMinutes} min effort
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-zinc-500">Run a scan to populate offers.</p>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-4">
          <p className="text-xs font-medium text-zinc-500">Radar Status</p>
          <p className="mt-1 text-lg font-bold text-zinc-950 flex items-center gap-1.5">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            {offers.length} Institutions Watched
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            Last scanned {generatedAt.slice(0, 10)} · Zero affiliate bias
          </p>
        </div>
      </div>

      {/* Filters + Personal Math Panel */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Categories */}
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  category === c.key
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Sort */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-zinc-500 font-medium">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-zinc-800 focus:border-emerald-600 focus:outline-none"
            >
              <option value="net_desc">Highest True Net Profit</option>
              <option value="friction_asc">Lowest Friction (Fewest Strings)</option>
              <option value="hourly_desc">Best $/Hour of Effort</option>
              <option value="expiry_asc">Expiring Soonest</option>
            </select>
          </div>
        </div>

        {/* Constraint Toggles + Personal Math */}
        <div className="flex flex-col gap-3 border-t border-zinc-100 pt-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 mr-1">
              <Filter className="h-3.5 w-3.5" /> Constraints:
            </span>
            <FilterChip
              active={lowFrictionOnly}
              onClick={() => setLowFrictionOnly((v) => !v)}
              label="Low friction only"
            />
            <FilterChip
              active={noHardCredit}
              onClick={() => setNoHardCredit((v) => !v)}
              label="No hard credit hit"
            />
            <FilterChip
              active={zeroMonthlyFee}
              onClick={() => setZeroMonthlyFee((v) => !v)}
              label="$0 monthly fee"
            />
            <FilterChip
              active={noDirectDeposit}
              onClick={() => setNoDirectDeposit((v) => !v)}
              label="No direct deposit"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 text-zinc-500 font-medium">
              <SlidersHorizontal className="h-3.5 w-3.5" /> HISA rate:
            </span>
            <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-0.5">
              {HISA_RATES.map((rate) => (
                <button
                  key={rate.value}
                  type="button"
                  onClick={() => setPrefs((p) => ({ ...p, hisaRate: rate.value }))}
                  className={`rounded-md px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                    prefs.hisaRate === rate.value
                      ? "bg-white text-zinc-950 shadow-2xs"
                      : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  {rate.label}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-1.5 font-medium text-zinc-700 cursor-pointer">
              <input
                type="checkbox"
                checked={prefs.avoidCashLockup}
                onChange={(e) =>
                  setPrefs((p) => ({ ...p, avoidCashLockup: e.target.checked }))
                }
                className="rounded border-zinc-300 accent-emerald-700"
              />
              No cash lockup
            </label>
          </div>
        </div>
      </div>

      {/* Offer Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center">
          <p className="text-sm font-semibold text-zinc-800">
            No offers match all of your active filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setNoHardCredit(false);
              setNoDirectDeposit(false);
              setZeroMonthlyFee(false);
              setLowFrictionOnly(false);
            }}
            className="mt-3 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const { raw, breakdown } = item;
            return (
              <Link
                key={raw.id}
                href={`/offers/${raw.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs transition-all hover:border-emerald-400 hover:shadow-md"
              >
                <div>
                  {/* Card Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: raw.institutionColor }}
                      />
                      <span className="text-xs font-bold uppercase tracking-wide text-zinc-500 truncate">
                        {raw.institution}
                      </span>
                      <CategoryPill category={raw.category} />
                    </div>
                    <VerdictBadge verdict={item.verdict} />
                  </div>

                  {/* Title & Summary */}
                  <h3 className="mt-2.5 text-lg font-bold tracking-tight text-zinc-950 group-hover:text-emerald-800 transition-colors">
                    {raw.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-600 line-clamp-2 leading-relaxed">
                    {raw.summary}
                  </p>

                  {/* Profit Math Box */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-zinc-50 border border-zinc-200/70 p-3">
                    <div>
                      <p className="text-[11px] text-zinc-500">Headline</p>
                      <p className="text-sm font-bold text-zinc-800 tabular-nums">
                        {formatCAD(raw.headlineBonus)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-zinc-500">Hidden Cost</p>
                      <p className="text-sm font-semibold text-zinc-600 tabular-nums">
                        {breakdown.totalCost > 0 ? `-${formatCAD(breakdown.totalCost)}` : "$0"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-emerald-700">True Net</p>
                      <p className="text-base font-extrabold text-emerald-800 tabular-nums">
                        {formatCAD(breakdown.trueNetValue)}
                      </p>
                    </div>
                  </div>

                  {/* Key Constraints Pills */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5 text-[11px]">
                    <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-700 font-medium">
                      {item.recommendedExitMonths > 0
                        ? `Hold ${item.recommendedExitMonths} mo`
                        : "No hold window"}
                    </span>
                    {raw.monthlyFee === 0 ? (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-800 font-medium">
                        $0/mo fee
                      </span>
                    ) : breakdown.idleCashLocked > 0 ? (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-800 font-medium">
                        Lock {formatCAD(breakdown.idleCashLocked)} or pay ${raw.monthlyFee}/mo
                      </span>
                    ) : (
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-amber-800 font-medium">
                        ${raw.monthlyFee}/mo fee
                      </span>
                    )}
                    {raw.requiresDirectDeposit && (
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-700">
                        Direct deposit
                      </span>
                    )}
                    {raw.minInvestedTransfer && (
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-700">
                        {formatCAD(raw.minInvestedTransfer)}+ transfer
                      </span>
                    )}
                    {raw.creditImpact === "hard" ? (
                      <span className="rounded-md bg-rose-50 px-2 py-0.5 text-rose-700 font-medium">
                        Hard credit pull
                      </span>
                    ) : (
                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-zinc-600">
                        No hard credit hit
                      </span>
                    )}
                  </div>
                </div>

                {/* Footer Row */}
                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                  <div className="space-y-1">
                    <FrictionMeter score={item.frictionScore} label={item.frictionLabel} />
                    <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1 text-zinc-500 font-medium tabular-nums">
                        <Clock className="h-3 w-3" /> ~{formatCAD(item.effectiveHourlyRate)}/hr
                      </span>
                      <span>·</span>
                      <VerificationBadge
                        method={raw.verificationMethod}
                        verifiedAt={raw.lastVerifiedAt}
                      />
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 group-hover:translate-x-0.5 transition-transform">
                    Playbook
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Subtle explainer */}
      <p className="flex items-center gap-1.5 text-xs text-zinc-500">
        <Sparkles className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
        Every card automatically picks the cheaper path between paying monthly fees and waiving them with a minimum balance, based on your HISA rate above.
      </p>
    </section>
  );
}

function FilterChip({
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
      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
        active
          ? "border-emerald-600 bg-emerald-50 text-emerald-800"
          : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
      }`}
    >
      {label}
    </button>
  );
}
