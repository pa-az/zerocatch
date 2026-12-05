"use client";

import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import type { ScoredOffer } from "@/lib/types";
import { OfferDetailView } from "./OfferDetailView";

const SAMPLE_PROMO_TEXT = `Example Bank Premier Chequing Offer: Open a new Premier Chequing Account by June 30, 2027 and earn $450 cash. Complete 1 recurring payroll direct deposit of $500+ within 60 days and 2 online bill payments of $50+. Monthly fee is $16.95, waived when you keep a $4,000 minimum daily balance. Account must remain open in good standing for 12 months or the $450 bonus may be clawed back. New customers only (no chequing account in the last 3 years).`;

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
    <section id="analyzer" className="scroll-mt-24">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 shadow-2xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              Live Fine-Print Decoder
            </div>
            <h2 className="mt-2 text-xl sm:text-2xl font-bold tracking-tight text-zinc-950">
              Spotted an ad or email offer? Check the real catch.
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Paste any Canadian bank/brokerage promo URL or copy-paste the fine print. ZeroCatch extracts the strings and runs the exact net-profit math.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("url")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === "url"
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            }`}
          >
            Paste Promo URL
          </button>
          <button
            type="button"
            onClick={() => setMode("text")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              mode === "text"
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            }`}
          >
            Paste Fine Print / Ad Copy
          </button>
          {mode === "text" && (
            <button
              type="button"
              onClick={() => setText(SAMPLE_PROMO_TEXT)}
              className="ml-auto text-xs font-medium text-emerald-700 hover:underline cursor-pointer"
            >
              Load sample fine print
            </button>
          )}
        </div>

        <form onSubmit={handleAnalyze} className="mt-4 space-y-3">
          {mode === "url" ? (
            <input
              type="url"
              required
              placeholder="https://www.cibc.com/en/special-offers/smart-cash-offer.html"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          ) : (
            <textarea
              required
              rows={5}
              placeholder="Paste the promotional offer text, email copy, or Terms & Conditions snippet here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50/50 px-4 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-zinc-500">
              AI extracts structured rules; deterministic math computes fees, HISA drag, and friction.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Decoding fine print...
                </>
              ) : (
                "Calculate Real Net Profit"
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-8 border-t border-zinc-200 pt-6">
            <OfferDetailView offer={result.raw} compact />
          </div>
        )}
      </div>
    </section>
  );
}
