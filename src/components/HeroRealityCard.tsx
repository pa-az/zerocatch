"use client";

import { useState } from "react";

/**
 * Option A signature hero card: high-contrast toggle between "The ad" and "After fine print".
 */
export function HeroRealityCard() {
  const [view, setView] = useState<"reality" | "ad">("reality");

  return (
    <div
      className="rounded-2xl border border-[var(--accent-border)] bg-[var(--surface)] p-4 sm:p-6 transition-shadow"
      style={{ boxShadow: "var(--hero-glow)" }}
    >
      {/* Centered segmented toggle like Option A */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-full border border-[var(--border)] bg-[var(--pill-bg)] p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setView("ad")}
            className={`rounded-full px-3 sm:px-3.5 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap ${
              view === "ad"
                ? "bg-[var(--btn-bg)] text-[var(--btn-ink)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            The ad
          </button>
          <button
            type="button"
            onClick={() => setView("reality")}
            className={`rounded-full px-3 sm:px-3.5 py-1 font-medium transition-colors cursor-pointer whitespace-nowrap ${
              view === "reality"
                ? "bg-[var(--surface-hover)] text-[var(--ink)] border border-[var(--border-strong)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)]"
            }`}
          >
            After fine print
          </button>
        </div>
      </div>

      {view === "ad" ? (
        <div className="mt-4 sm:mt-6 text-center space-y-1.5 sm:space-y-2">
          <p className="font-mono-num text-3xl sm:text-[42px] font-bold tracking-tight text-[var(--ink)] whitespace-nowrap">
            $600 <span className="text-xl sm:text-2xl font-medium text-[var(--ink-secondary)]">cash</span>
          </p>
          <p className="text-xs text-[var(--ink-secondary)]">
            &ldquo;Open a new chequing account and get $600 free.&rdquo;
          </p>
          <p className="pt-0.5 text-[11px] text-[var(--ink-muted)]">
            *Minimum balance, monthly fees &amp; 12-month clawback apply.
          </p>
        </div>
      ) : (
        <div className="mt-4 sm:mt-6 text-center space-y-2">
          <div className="flex items-baseline justify-center gap-2 sm:gap-3 font-mono-num whitespace-nowrap">
            <span className="text-xl sm:text-3xl font-medium text-[var(--ink-muted)] line-through">
              $600
            </span>
            <span className="text-base sm:text-xl text-[var(--ink-muted)]">&rarr;</span>
            <span className="text-3xl sm:text-[40px] font-bold tracking-tight text-[var(--accent)]">
              $460 <span className="text-lg sm:text-2xl font-semibold">net</span>
            </span>
          </div>
          <p className="text-xs text-[var(--ink-secondary)]">
            CIBC Smart Account · Minus $140 idle cash lockup &amp; 12 mo hold.
          </p>
        </div>
      )}
    </div>
  );
}
