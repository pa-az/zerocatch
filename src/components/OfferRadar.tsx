"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { OfferCategory, RawOfferTerms, ScoredOffer } from "@/lib/types";
import { EaseRing, InstitutionMonogram, formatCAD } from "./OfferBadges";

type GroupKey = "banking" | "brokerage" | "telecom" | "fintech" | "all";
type SortKey = "net_desc" | "ease_desc";

const MY_PROVIDERS_STORAGE_KEY = "zerocatch-my-banks:v1";

interface CategoryGroup {
  key: Exclude<GroupKey, "all">;
  index: string;
  title: string;
  description: string;
  categories: OfferCategory[];
}

const GROUPS: CategoryGroup[] = [
  {
    key: "banking",
    index: "01",
    title: "Banking",
    description: "Chequing, savings & bundles",
    categories: ["chequing", "savings", "bundle"],
  },
  {
    key: "brokerage",
    index: "02",
    title: "Brokerages",
    description: "Investment transfer matches",
    categories: ["brokerage"],
  },
  {
    key: "telecom",
    index: "03",
    title: "Telecom & Internet",
    description: "No-contract switch credits",
    categories: ["telecom"],
  },
  {
    key: "fintech",
    index: "04",
    title: "Fintech & Cashback",
    description: "Everyday apps & sign-up perks",
    categories: ["fintech"],
  },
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
  const [selectedGroup, setSelectedGroup] = useState<GroupKey | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>("net_desc");
  const [showMyProviders, setShowMyProviders] = useState(false);
  const [myProviders, setMyProviders] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(MY_PROVIDERS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setMyProviders(parsed.filter((v): v is string => typeof v === "string"));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function updateMyProviders(next: string[]) {
    setMyProviders(next);
    try {
      localStorage.setItem(MY_PROVIDERS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function toggleProvider(institution: string) {
    if (myProviders.includes(institution)) {
      updateMyProviders(myProviders.filter((b) => b !== institution));
    } else {
      updateMyProviders([...myProviders, institution]);
    }
  }

  const allScored = useMemo(
    () => offers.map((o) => scoreOffer(o, DEFAULT_PREFERENCES)),
    [offers]
  );

  const groupSummaries = useMemo(() => {
    return GROUPS.map((g) => {
      const items = allScored.filter((s) => g.categories.includes(s.raw.category));
      const maxNet = items.reduce(
        (max, s) => Math.max(max, Math.round(s.breakdown.trueNetValue)),
        0
      );
      return { ...g, count: items.length, maxNet };
    });
  }, [allScored]);

  const activeGroupMeta = GROUPS.find((g) => g.key === selectedGroup);

  const groupOffers = useMemo(() => {
    if (!selectedGroup) return [];
    if (selectedGroup === "all") return allScored;
    const cats = GROUPS.find((g) => g.key === selectedGroup)?.categories ?? [];
    return allScored.filter((s) => cats.includes(s.raw.category));
  }, [allScored, selectedGroup]);

  const groupInstitutions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of groupOffers) {
      if (!map.has(s.raw.institution)) map.set(s.raw.institution, s.raw.institutionColor);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, color]) => ({ name, color }));
  }, [groupOffers]);

  const activeSelectedInGroup = useMemo(
    () => groupInstitutions.filter((i) => myProviders.includes(i.name)).length,
    [groupInstitutions, myProviders]
  );

  const { visible, hiddenCount } = useMemo(() => {
    let hidden = 0;
    const eligible = groupOffers.filter(({ raw }) => {
      const isIneligible = raw.newCustomersOnly && myProviders.includes(raw.institution);
      if (isIneligible) {
        hidden += 1;
        return false;
      }
      return true;
    });

    const sorted = [...eligible].sort((a, b) => {
      if (sortBy === "ease_desc") {
        return a.frictionScore - b.frictionScore || b.breakdown.trueNetValue - a.breakdown.trueNetValue;
      }
      return b.breakdown.trueNetValue - a.breakdown.trueNetValue;
    });

    return { visible: sorted, hiddenCount: hidden };
  }, [groupOffers, myProviders, sortBy]);

  // Step 1: Editorial Numbered Category Picker
  if (!selectedGroup) {
    return (
      <section id="radar" className="space-y-6">
        <div className="flex items-baseline justify-between border-b border-[#e3dfd6] pb-2.5">
          <span className="font-mono-num text-[11px] uppercase tracking-[0.14em] text-[#8c867c]">
            Choose a category
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedGroup("all");
              setShowMyProviders(false);
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#57534e] hover:text-[#141413] transition-colors cursor-pointer"
          >
            <span>Browse all {allScored.length}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2">
          {groupSummaries.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => {
                setSelectedGroup(g.key);
                setShowMyProviders(false);
              }}
              className="group text-left rounded-2xl border border-[#e3dfd6] bg-[#fdfcf9] p-6 transition-all hover:border-[#141413] hover:bg-[#faf8f3] cursor-pointer flex flex-col justify-between gap-7"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-num text-[11px] text-[#8c867c]">
                  {g.index}
                </span>
                <ArrowRight className="h-4 w-4 text-[#cfc9bc] group-hover:text-[#141413] group-hover:translate-x-0.5 transition-all" />
              </div>

              <div>
                <h2 className="font-serif-display text-3xl leading-tight tracking-tight text-[#141413]">
                  {g.title}
                </h2>
                <p className="mt-1 text-xs text-[#57534e]">{g.description}</p>
              </div>

              <div className="flex items-baseline justify-between border-t border-[#ece8de] pt-3.5 text-xs">
                <span className="text-[#8c867c]">
                  {g.count} {g.count === 1 ? "offer" : "offers"}
                </span>
                {g.maxNet > 0 && (
                  <span className="font-mono-num font-medium text-[#0d6e46]">
                    Up to {formatCAD(g.maxNet)}
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>
    );
  }

  // Step 2: Focused Editorial Ledger for Selected Category
  return (
    <section id="radar" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedGroup(null);
              setShowMyProviders(false);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-[#dcd7cc] bg-[#fdfcf9] px-3 py-1.5 text-xs font-medium text-[#57534e] hover:border-[#141413] hover:text-[#141413] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Categories</span>
          </button>
          <h2 className="font-serif-display text-2xl leading-none tracking-tight text-[#141413]">
            {activeGroupMeta ? activeGroupMeta.title : "All Canadian offers"}
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <select
            aria-label="Sort offers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-full border border-[#dcd7cc] bg-[#fdfcf9] px-3 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413] focus:outline-none cursor-pointer"
          >
            <option value="net_desc">Highest net</option>
            <option value="ease_desc">Easiest first</option>
          </select>

          <button
            type="button"
            onClick={() => setShowMyProviders((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              showMyProviders || activeSelectedInGroup > 0
                ? "border-[#141413] bg-[#141413] text-[#fdfcf9]"
                : "border-[#dcd7cc] bg-[#fdfcf9] text-[#141413] hover:border-[#141413]"
            }`}
          >
            <span>Already have</span>
            {activeSelectedInGroup > 0 && (
              <span className="font-mono-num opacity-80">({activeSelectedInGroup})</span>
            )}
          </button>
        </div>
      </div>

      {/* Minimal "Already have" Drawer */}
      {showMyProviders && (
        <div className="space-y-3 rounded-2xl border border-[#e3dfd6] bg-[#fdfcf9] p-4 text-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-medium text-[#141413]">
              Tap any provider you already use to hide its new-customer offers.
            </p>
            <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#8c867c]">
              Saved in browser
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {groupInstitutions.map((inst) => {
              const selected = myProviders.includes(inst.name);
              return (
                <button
                  key={inst.name}
                  type="button"
                  onClick={() => toggleProvider(inst.name)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#141413] text-[#fdfcf9] font-medium"
                      : "bg-[#f6f4ef] text-[#57534e] border border-[#e3dfd6] hover:border-[#141413] hover:text-[#141413]"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: selected ? "#4ade80" : inst.color }}
                  />
                  <span>{inst.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Alternating Warm Paper Ledger */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-[#e3dfd6] bg-[#fdfcf9] py-14 text-center">
          <p className="text-sm text-[#57534e]">
            All offers in this category are hidden by your &ldquo;Already have&rdquo; list.
          </p>
          <button
            type="button"
            onClick={() => updateMyProviders([])}
            className="mt-3 text-xs font-medium text-[#141413] underline underline-offset-4 cursor-pointer"
          >
            Reset selection
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e3dfd6] bg-[#fdfcf9]">
          <div className="hidden sm:grid sm:grid-cols-[1fr_76px_124px_18px] items-center gap-4 border-b border-[#e3dfd6] bg-[#f3f0e8]/75 px-5 py-2.5 font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#8c867c]">
            <span>Offer</span>
            <span className="text-center">Ease</span>
            <span className="text-right">True net</span>
            <span />
          </div>

          <div className="divide-y divide-[#ece8de]">
            {visible.map((item, idx) => {
              const { raw, breakdown } = item;
              const isStrong = item.verdict === "Strong Yes" || item.verdict === "Worth It";
              const isSkip = item.verdict === "Skip";
              const shortAccount = cleanAccountName(raw.institution, raw.accountName);

              return (
                <Link
                  key={raw.id}
                  href={`/offers/${raw.slug}`}
                  className={`group grid grid-cols-[1fr_auto_auto] sm:grid-cols-[1fr_76px_124px_18px] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-[#e6f2ec]/55 ${
                    idx % 2 === 1 ? "bg-[#f6f4ef]/75" : "bg-[#fdfcf9]"
                  }`}
                >
                  {/* Monogram + Institution + Catch */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    <InstitutionMonogram
                      institution={raw.institution}
                      color={raw.institutionColor}
                    />
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-[15px] font-semibold tracking-tight text-[#141413] group-hover:text-[#0d6e46] transition-colors">
                          {raw.institution}
                        </span>
                        <span className="text-[13px] text-[#57534e] truncate">
                          {shortAccount}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#8c867c] truncate">
                        {summarizeCatch(item)}
                      </p>
                    </div>
                  </div>

                  {/* Circular Ease Ring */}
                  <div className="flex justify-center">
                    <EaseRing frictionScore={item.frictionScore} size={34} />
                  </div>

                  {/* Net Value */}
                  <div className="text-right">
                    <div
                      className={`font-mono-num text-[17px] font-semibold tracking-tight ${
                        isStrong
                          ? "text-[#0d6e46]"
                          : isSkip
                            ? "text-[#8c867c]"
                            : "text-[#141413]"
                      }`}
                    >
                      {formatCAD(breakdown.trueNetValue)}
                    </div>
                    <div className="font-mono-num text-[10px] text-[#8c867c]">
                      {breakdown.totalCost > 0
                        ? `${formatCAD(raw.headlineBonus)} − ${formatCAD(breakdown.totalCost)}`
                        : `${formatCAD(raw.headlineBonus)} · $0 cost`}
                    </div>
                  </div>

                  <ChevronRight className="hidden sm:block h-4 w-4 text-[#cfc9bc] group-hover:text-[#141413] group-hover:translate-x-0.5 transition-all" />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {hiddenCount > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-[#57534e]">
          <span>
            {hiddenCount} hidden from providers you already have.
          </span>
          <button
            type="button"
            onClick={() => setShowMyProviders(true)}
            className="font-medium text-[#141413] hover:underline underline-offset-4 cursor-pointer"
          >
            Edit
          </button>
        </div>
      )}
    </section>
  );
}
