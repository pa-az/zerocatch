"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Landmark,
  Smartphone,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { OfferCategory, RawOfferTerms, ScoredOffer } from "@/lib/types";
import { EaseRing, formatCAD } from "./OfferBadges";

type GroupKey = "banking" | "brokerage" | "telecom" | "fintech" | "all";
type SortKey = "net_desc" | "ease_desc";

const MY_PROVIDERS_STORAGE_KEY = "zerocatch-my-banks:v1";

interface CategoryGroup {
  key: Exclude<GroupKey, "all">;
  title: string;
  description: string;
  categories: OfferCategory[];
  icon: "bank" | "brokerage" | "telecom" | "fintech";
}

const GROUPS: CategoryGroup[] = [
  {
    key: "banking",
    title: "Banking",
    description: "Chequing, savings & account bundles from Canadian banks.",
    categories: ["chequing", "savings", "bundle"],
    icon: "bank",
  },
  {
    key: "brokerage",
    title: "Brokerages",
    description: "Investment account transfer matches & fee rebates.",
    categories: ["brokerage"],
    icon: "brokerage",
  },
  {
    key: "telecom",
    title: "Telecom & Internet",
    description: "No-contract phone & home internet switch credits.",
    categories: ["telecom"],
    icon: "telecom",
  },
  {
    key: "fintech",
    title: "Fintech & Cashback",
    description: "Everyday spending apps & cashback sign-up bonuses.",
    categories: ["fintech"],
    icon: "fintech",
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

function GroupIcon({ kind }: { kind: CategoryGroup["icon"] }) {
  const cls = "h-4.5 w-4.5 text-[#0d8a58]";
  switch (kind) {
    case "bank":
      return <Landmark className={cls} />;
    case "brokerage":
      return <TrendingUp className={cls} />;
    case "telecom":
      return <Smartphone className={cls} />;
    case "fintech":
      return <Wallet className={cls} />;
  }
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

  // Step 1: Clean Category Picker on start
  if (!selectedGroup) {
    return (
      <section id="radar" className="space-y-6">
        <div className="grid gap-3.5 sm:grid-cols-2">
          {groupSummaries.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => {
                setSelectedGroup(g.key);
                setShowMyProviders(false);
              }}
              className="group text-left rounded-2xl border border-[#e6eaf0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all hover:border-[#0d8a58]/50 hover:shadow-[0_4px_12px_rgba(15,23,42,0.06)] cursor-pointer flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef6f2]">
                    <GroupIcon kind={g.icon} />
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#cbd5e1] group-hover:text-[#0d8a58] group-hover:translate-x-0.5 transition-all" />
                </div>

                <div>
                  <h2 className="text-base font-semibold tracking-tight text-[#0f172a]">
                    {g.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#64748b]">
                    {g.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-3 text-xs tabular-nums">
                <span className="text-[#64748b]">
                  {g.count} {g.count === 1 ? "offer" : "offers"}
                </span>
                {g.maxNet > 0 && (
                  <span className="font-semibold text-[#0d8a58]">
                    Up to {formatCAD(g.maxNet)} net
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setSelectedGroup("all");
              setShowMyProviders(false);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748b] hover:text-[#0f172a] transition-colors cursor-pointer"
          >
            <span>Or browse all {allScored.length} Canadian offers</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  // Step 2: Focused Ledger for Selected Category
  return (
    <section id="radar" className="space-y-4">
      {/* Compact Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedGroup(null);
              setShowMyProviders(false);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#e2e7ef] bg-white px-2.5 py-1.5 text-xs font-medium text-[#475569] hover:text-[#0f172a] hover:border-[#cbd5e1] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Categories</span>
          </button>
          <h2 className="text-base font-semibold tracking-tight text-[#0f172a]">
            {activeGroupMeta ? activeGroupMeta.title : "All offers"}
          </h2>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <select
            aria-label="Sort offers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-lg border border-[#e2e7ef] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:border-[#cbd5e1] focus:outline-none cursor-pointer"
          >
            <option value="net_desc">Highest net</option>
            <option value="ease_desc">Easiest first</option>
          </select>

          <button
            type="button"
            onClick={() => setShowMyProviders((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              showMyProviders || activeSelectedInGroup > 0
                ? "border-[#0f172a] bg-[#0f172a] text-white"
                : "border-[#e2e7ef] bg-white text-[#334155] hover:border-[#cbd5e1]"
            }`}
          >
            <span>Already have</span>
            {activeSelectedInGroup > 0 && (
              <span className="tabular-nums opacity-85">({activeSelectedInGroup})</span>
            )}
          </button>
        </div>
      </div>

      {/* Minimal "Already have" Drawer — no extra toggles */}
      {showMyProviders && (
        <div className="space-y-3 rounded-2xl border border-[#e6eaf0] bg-white p-4 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-medium text-[#0f172a]">
              Tap any provider you already use to hide its new-customer offers.
            </p>
            <span className="text-[11px] text-[#94a3b8]">Saved in this browser</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {groupInstitutions.map((inst) => {
              const selected = myProviders.includes(inst.name);
              return (
                <button
                  key={inst.name}
                  type="button"
                  onClick={() => toggleProvider(inst.name)}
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
        </div>
      )}

      {/* Clean Alternating Ledger with Circular Ease Ring */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-[#e6eaf0] bg-white py-14 text-center">
          <p className="text-sm text-[#475569]">
            All offers in this category are hidden by your &ldquo;Already have&rdquo; list.
          </p>
          <button
            type="button"
            onClick={() => updateMyProviders([])}
            className="mt-3 text-xs font-medium text-[#0f172a] underline underline-offset-4 cursor-pointer"
          >
            Reset selection
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e6eaf0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          {/* Column Header */}
          <div className="hidden sm:grid sm:grid-cols-[1fr_76px_118px_18px] items-center gap-4 border-b border-[#e6eaf0] bg-[#f8fafc] px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-[#94a3b8]">
            <span>Offer</span>
            <span className="text-center">Ease</span>
            <span className="text-right">True net</span>
            <span />
          </div>

          <div className="divide-y divide-[#edf0f5]">
            {visible.map((item, idx) => {
              const { raw, breakdown } = item;
              const isStrong = item.verdict === "Strong Yes" || item.verdict === "Worth It";
              const isSkip = item.verdict === "Skip";
              const shortAccount = cleanAccountName(raw.institution, raw.accountName);

              return (
                <Link
                  key={raw.id}
                  href={`/offers/${raw.slug}`}
                  className={`group grid grid-cols-[1fr_auto_auto] sm:grid-cols-[1fr_76px_118px_18px] items-center gap-x-4 gap-y-1 px-5 py-4 transition-colors hover:bg-[#eef4f2]/70 ${
                    idx % 2 === 1 ? "bg-[#f8fafc]/85" : "bg-white"
                  }`}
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
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748b] truncate">
                        {summarizeCatch(item)}
                      </p>
                    </div>
                  </div>

                  {/* Circular Ease Rating */}
                  <div className="flex justify-center">
                    <EaseRing frictionScore={item.frictionScore} size={34} />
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
                  <ChevronRight className="hidden sm:block h-4 w-4 text-[#cbd5e1] group-hover:text-[#0f172a] group-hover:translate-x-0.5 transition-all" />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {hiddenCount > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-[#64748b]">
          <span>
            {hiddenCount} hidden from providers you already have.
          </span>
          <button
            type="button"
            onClick={() => setShowMyProviders(true)}
            className="font-medium text-[#0f172a] hover:underline underline-offset-4 cursor-pointer"
          >
            Edit
          </button>
        </div>
      )}
    </section>
  );
}
