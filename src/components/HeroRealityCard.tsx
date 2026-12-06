"use client";

import { useState } from "react";

/**
 * Interactive hero slip that visually demonstrates ZeroCatch in 2 seconds:
 * flip between what a bank advertises ("The ad") and what you actually keep ("The catch").
 */
export function HeroRealityCard() {
  const [view, setView] = useState<"reality" | "ad">("reality");

  return (
    <div className="rounded-2xl border border-[#dcd7cc] bg-[#fdfcf9] p-5 shadow-[0_8px_30px_rgba(20,20,19,0.05)]">
      {/* Top toggle */}
      <div className="flex items-center justify-between gap-2 border-b border-[#ece8de] pb-3">
        <span className="font-mono-num text-[10px] uppercase tracking-[0.14em] text-[#8c867c]">
          Example · Chequing Promo
        </span>

        <div className="inline-flex rounded-full bg-[#f0ece3] p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setView("ad")}
            className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${
              view === "ad"
                ? "bg-[#141413] text-[#fdfcf9] font-medium"
                : "text-[#57534e] hover:text-[#141413]"
            }`}
          >
            The ad
          </button>
          <button
            type="button"
            onClick={() => setView("reality")}
            className={`rounded-full px-2.5 py-0.5 transition-colors cursor-pointer ${
              view === "reality"
                ? "bg-[#0d6e46] text-[#fdfcf9] font-medium"
                : "text-[#57534e] hover:text-[#141413]"
            }`}
          >
            After fine print
          </button>
        </div>
      </div>

      {view === "ad" ? (
        <div className="pt-5 pb-2 space-y-3">
          <p className="text-xs text-[#8c867c]">What the banner says</p>
          <div className="font-serif-display text-5xl leading-none tracking-tight text-[#141413]">
            $600 <span className="italic text-[#57534e] text-3xl">cash</span>
          </div>
          <p className="text-xs leading-relaxed text-[#57534e] pt-1">
            &ldquo;Open a new chequing account today and get $600 free.&rdquo;
          </p>
          <p className="font-mono-num text-[10px] text-[#a8a29e] pt-2">
            *Terms, fees, minimum balance &amp; 12-month clawback apply.
          </p>
        </div>
      ) : (
        <div className="pt-4 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-[#8c867c]">True net profit</span>
            <span className="font-mono-num text-xs text-[#a8a29e] line-through">
              $600
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="font-serif-display text-5xl leading-none tracking-tight text-[#0d6e46]">
              $460
            </span>
            <span className="font-mono-num text-[11px] text-[#0d6e46] bg-[#e6f2ec] px-2 py-0.5 rounded-full">
              −$140 hidden cost
            </span>
          </div>

          <div className="border-t border-dashed border-[#e3dfd6] pt-3 space-y-1.5 font-mono-num text-[11px] text-[#57534e]">
            <div className="flex justify-between">
              <span>$4,000 idle cash (3.5% HISA)</span>
              <span>−$140</span>
            </div>
            <div className="flex justify-between">
              <span>Clawback hold window</span>
              <span>12 mo</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
