"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import { DEFAULT_PREFERENCES, scoreOffer } from "@/lib/scoring";
import type { OfferCategory, RawOfferTerms, ScoredOffer } from "@/lib/types";
import { CreditImpactBadge, EaseRing, InstitutionMonogram, formatCAD } from "./OfferBadges";

type GroupKey = "banking" | "brokerage" | "telecom" | "fintech" | "all";
type SortKey = "net_desc" | "ease_desc";

const MY_PROVIDERS_STORAGE_KEY = "zerocatch-my-banks:v1";

interface CategoryGroup {
  key: Exclude<GroupKey, "all">;
  title: string;
  description: string;
  categories: OfferCategory[];
}

const GROUPS: CategoryGroup[] = [
  {
    key: "banking",
    title: "Banking",
    description: "Chequing, savings & bundles",
    categories: ["chequing", "savings", "bundle"],
  },
  {
    key: "brokerage",
    title: "Brokerages",
    description: "Investment transfer matches",
    categories: ["brokerage"],
  },
  {
    key: "telecom",
    title: "Telecom & Internet",
    description: "No-contract switch credits",
    categories: ["telecom"],
  },
  {
    key: "fintech",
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
    () =>
      offers
        .filter((o) => o.headlineBonus > 0)
        .map((o) => scoreOffer(o, DEFAULT_PREFERENCES)),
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
    const names = new Set<string>();
    for (const s of groupOffers) names.add(s.raw.institution);
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [groupOffers]);

  const activeSelectedInGroup = useMemo(
    () => groupInstitutions.filter((name) => myProviders.includes(name)).length,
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

  // Step 1: Sleek Option A 2x2 Category Tiles
  if (!selectedGroup) {
    return (
      <section id="radar" className="space-y-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            Choose a category
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedGroup("all");
              setShowMyProviders(false);
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <span>Browse all {allScored.length}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-3 sm:gap-3.5 sm:grid-cols-2">
          {groupSummaries.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => {
                setSelectedGroup(g.key);
                setShowMyProviders(false);
              }}
              className="group text-left rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6 transition-all hover:border-[var(--accent-border)] hover:bg-[var(--surface-hover)] cursor-pointer flex items-center justify-between gap-3"
            >
              <div className="space-y-0.5 sm:space-y-1 min-w-0">
                <h2 className="text-[16px] sm:text-lg font-semibold tracking-tight text-[var(--ink)]">
                  {g.title}
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  {g.description} · {g.count} {g.count === 1 ? "offer" : "offers"}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="text-[10px] sm:text-[11px] font-medium text-[var(--ink-muted)]">Up to</p>
                <p className="font-mono-num text-lg sm:text-xl font-bold text-[var(--accent)]">
                  {formatCAD(g.maxNet)}
                </p>
              </div>
            </button>
          ))}
        </div>

        <nav aria-label="All active Canadian offers" className="space-y-2.5 pt-1">
          <span className="block text-[11px] font-medium text-[var(--ink-muted)]">
            Jump to any offer
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[...allScored]
              .sort((a, b) => b.breakdown.trueNetValue - a.breakdown.trueNetValue)
              .map(({ raw, breakdown }) => (
                <Link
                  key={raw.id}
                  href={`/offers/${raw.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] transition-colors"
                >
                  <span>{raw.institution}</span>
                  <span className="font-mono-num font-semibold text-[var(--ink)]">
                    {formatCAD(breakdown.trueNetValue)}
                  </span>
                </Link>
              ))}
          </div>
        </nav>
      </section>
    );
  }

  // Step 2: Focused Ledger for Selected Category
  return (
    <section id="radar" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedGroup(null);
              setShowMyProviders(false);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 sm:py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Categories</span>
          </button>
          <h2 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--ink)]">
            {activeGroupMeta ? activeGroupMeta.title : "All Canadian offers"}
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 text-xs">
          <select
            aria-label="Sort offers"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 sm:py-1.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--border-strong)] focus:outline-none cursor-pointer"
          >
            <option value="net_desc">Highest net</option>
            <option value="ease_desc">Easiest first</option>
          </select>

          <button
            type="button"
            onClick={() => setShowMyProviders((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 sm:py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              showMyProviders || activeSelectedInGroup > 0
                ? "border-[var(--btn-bg)] bg-[var(--btn-bg)] text-[var(--btn-ink)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--border-strong)]"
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
        <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-medium text-[var(--ink)]">
              Tap any provider you already use to hide its new-customer offers.
            </p>
            <span className="text-[11px] text-[var(--ink-muted)]">Saved in browser</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {groupInstitutions.map((name) => {
              const selected = myProviders.includes(name);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => toggleProvider(name)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? "bg-[var(--btn-bg)] text-[var(--btn-ink)]"
                      : "bg-[var(--pill-bg)] text-[var(--ink-secondary)] border border-[var(--border)] hover:border-[var(--border-strong)] hover:text-[var(--ink)]"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Alternating High-Contrast Ledger */}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] py-14 text-center">
          <p className="text-sm text-[var(--ink-secondary)]">
            All offers in this category are hidden by your &ldquo;Already have&rdquo; list.
          </p>
          <button
            type="button"
            onClick={() => updateMyProviders([])}
            className="mt-3 text-xs font-semibold text-[var(--ink)] underline underline-offset-4 cursor-pointer"
          >
            Reset selection
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="hidden sm:grid sm:grid-cols-[1fr_92px_72px_118px_18px] items-center gap-4 border-b border-[var(--border)] bg-[var(--surface-alt)] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-muted)]">
            <span>Offer</span>
            <span className="text-center">Credit</span>
            <span className="text-center">Ease</span>
            <span className="text-right">True net</span>
            <span />
          </div>

          <div className="divide-y divide-[var(--border)]">
            {visible.map((item, idx) => {
              const { raw, breakdown } = item;
              const isStrong = item.verdict === "Strong Yes" || item.verdict === "Worth It";
              const isSkip = item.verdict === "Skip";
              const shortAccount = cleanAccountName(raw.institution, raw.accountName);
              const rowBg = idx % 2 === 1 ? "bg-[var(--surface-alt)]" : "bg-[var(--surface)]";

              return (
                <Link
                  key={raw.id}
                  href={`/offers/${raw.slug}`}
                  className={`group block px-4 py-3.5 sm:px-5 sm:py-4 transition-colors hover:bg-[var(--surface-hover)] ${rowBg}`}
                >
                  {/* Mobile layout: spacious 2-row card */}
                  <div className="space-y-2.5 sm:hidden">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <InstitutionMonogram institution={raw.institution} />
                        <div className="min-w-0">
                          <p className="text-[15px] font-semibold leading-snug tracking-tight text-[var(--ink)] truncate">
                            {raw.institution}
                          </p>
                          <p className="text-xs text-[var(--ink-secondary)] truncate">
                            {shortAccount}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div
                          className={`font-mono-num text-[17px] font-bold leading-snug tracking-tight ${
                            isStrong
                              ? "text-[var(--accent)]"
                              : isSkip
                                ? "text-[var(--ink-muted)]"
                                : "text-[var(--ink)]"
                          }`}
                        >
                          {formatCAD(breakdown.trueNetValue)}
                        </div>
                        <div className="font-mono-num text-[10px] text-[var(--ink-muted)]">
                          {breakdown.totalCost > 0
                            ? `${formatCAD(raw.headlineBonus)} − ${formatCAD(breakdown.totalCost)}`
                            : `${formatCAD(raw.headlineBonus)} · $0 cost`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-[var(--border)]/60 pt-2">
                      <p className="text-xs text-[var(--ink-muted)] line-clamp-1 min-w-0">
                        {summarizeCatch(item)}
                      </p>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <CreditImpactBadge impact={raw.creditImpact} />
                        <EaseRing frictionScore={item.frictionScore} size={30} />
                      </div>
                    </div>
                  </div>

                  {/* Desktop layout: sleek 5-column horizontal ledger */}
                  <div className="hidden sm:grid sm:grid-cols-[1fr_92px_72px_118px_18px] items-center gap-x-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <InstitutionMonogram institution={raw.institution} />
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="text-[15px] font-semibold tracking-tight text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                            {raw.institution}
                          </span>
                          <span className="text-[13px] text-[var(--ink-secondary)] truncate">
                            {shortAccount}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--ink-muted)] truncate">
                          {summarizeCatch(item)}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-center">
                      <CreditImpactBadge impact={raw.creditImpact} />
                    </div>

                    <div className="flex justify-center">
                      <EaseRing frictionScore={item.frictionScore} size={38} />
                    </div>

                    <div className="text-right">
                      <div
                        className={`font-mono-num text-[18px] font-bold tracking-tight ${
                          isStrong
                            ? "text-[var(--accent)]"
                            : isSkip
                              ? "text-[var(--ink-muted)]"
                              : "text-[var(--ink)]"
                        }`}
                      >
                        {formatCAD(breakdown.trueNetValue)}
                      </div>
                      <div className="font-mono-num text-[11px] text-[var(--ink-muted)]">
                        {breakdown.totalCost > 0
                          ? `${formatCAD(raw.headlineBonus)} − ${formatCAD(breakdown.totalCost)}`
                          : `${formatCAD(raw.headlineBonus)} · $0 cost`}
                      </div>
                    </div>

                    <ChevronRight className="h-4 w-4 text-[var(--ink-muted)] group-hover:text-[var(--ink)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {hiddenCount > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-[var(--ink-secondary)]">
          <span>
            {hiddenCount} hidden from providers you already have.
          </span>
          <button
            type="button"
            onClick={() => setShowMyProviders(true)}
            className="font-semibold text-[var(--ink)] hover:underline underline-offset-4 cursor-pointer"
          >
            Edit
          </button>
        </div>
      )}
    </section>
  );
}
