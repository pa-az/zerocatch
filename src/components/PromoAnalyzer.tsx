"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { ScoredOffer } from "@/lib/types";
import { OfferDetailView } from "./OfferDetailView";

const SAMPLE_PROMO_TEXT = `Premier Chequing Offer: Open a new Premier Chequing Account by June 30, 2027 and earn $450 cash. Complete 1 recurring payroll direct deposit of $500+ within 60 days and 2 online bill payments of $50+. Monthly fee is $16.95, waived when you keep a $4,000 minimum daily balance. Account must remain open in good standing for 12 months or the $450 bonus may be clawed back. New customers only (no chequing account in the last 3 years).`;

export function PromoAnalyzer() {
  const [mode, setMode] = useState<"url" | "text">("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScoredOffer | null>(null);

  async function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "url" ? { url: url.trim() } : { text: text.trim() }
        ),
      });
      const data = (await res.json()) as { scored?: ScoredOffer; error?: string };
      if (!res.ok || !data.scored) {
        throw new Error(data.error || "Could not analyze that offer.");
      }
      setResult(data.scored);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-5 rounded-2xl border border-[#e3dfd6] bg-[#fdfcf9] p-6">
        <div className="flex items-center gap-5 border-b border-[#ece8de] pb-2.5 text-[13px]">
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`pb-2.5 -mb-2.75 transition-colors cursor-pointer ${
              mode === "url"
                ? "font-semibold text-[#141413] border-b-[1.5px] border-[#141413]"
                : "text-[#57534e] hover:text-[#141413]"
            }`}
          >
            Promo URL
          </button>
          <button
            type="button"
            onClick={() => setMode("text")}
            className={`pb-2.5 -mb-2.75 transition-colors cursor-pointer ${
              mode === "text"
                ? "font-semibold text-[#141413] border-b-[1.5px] border-[#141413]"
                : "text-[#57534e] hover:text-[#141413]"
            }`}
          >
            Paste fine print
          </button>
          {mode === "text" && (
            <button
              type="button"
              onClick={() => setText(SAMPLE_PROMO_TEXT)}
              className="ml-auto text-xs text-[#57534e] hover:text-[#141413] cursor-pointer"
            >
              Try example
            </button>
          )}
        </div>

        <form onSubmit={handleAnalyze} className="space-y-3">
          {mode === "url" ? (
            <input
              type="url"
              required
              placeholder="https://www.cibc.com/en/special-offers/smart-cash-offer.html"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-xl border border-[#d6d1c6] bg-[#f6f4ef]/60 px-4 py-3 text-sm text-[#141413] placeholder:text-[#a8a29e] focus:border-[#141413] focus:bg-[#fdfcf9] focus:outline-none"
            />
          ) : (
            <textarea
              required
              rows={6}
              placeholder="Paste the ad copy, targeted email, or terms and conditions..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-[#d6d1c6] bg-[#f6f4ef]/60 px-4 py-3 text-sm text-[#141413] placeholder:text-[#a8a29e] focus:border-[#141413] focus:bg-[#fdfcf9] focus:outline-none"
            />
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-[#8c867c]">
              Deducts fees, cash lockup drag, and clawback risk automatically.
            </span>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-[#141413] px-5 py-2.5 text-xs font-medium text-[#fdfcf9] hover:bg-[#2a2926] disabled:opacity-50 transition-colors cursor-pointer shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Checking...
                </>
              ) : (
                "Run the math"
              )}
            </button>
          </div>
        </form>

        {error && <p className="text-xs text-rose-700">{error}</p>}
      </div>

      {result && <OfferDetailView offer={result.raw} />}
    </div>
  );
}
