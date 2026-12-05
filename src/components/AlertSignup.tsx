"use client";

import { useState } from "react";
import { Bell, CheckCircle2 } from "lucide-react";

export function AlertSignup() {
  const [email, setEmail] = useState("");
  const [minNetBonus, setMinNetBonus] = useState(200);
  const [lowFrictionOnly, setLowFrictionOnly] = useState(true);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setMessage("");
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, minNetBonus, lowFrictionOnly }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not subscribe.");
      setStatus("success");
      setMessage(data.message || "Subscribed!");
      setEmail("");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Failed to save.");
    }
  }

  return (
    <section id="alerts" className="scroll-mt-24">
      <div className="rounded-2xl bg-zinc-950 p-6 sm:p-8 text-white shadow-sm">
        <div className="grid gap-6 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
              <Bell className="h-3.5 w-3.5" />
              Zero-Spam Offer Alerts
            </div>
            <h2 className="mt-2.5 text-xl sm:text-2xl font-bold tracking-tight">
              Don&apos;t miss the next $500 easy win.
            </h2>
            <p className="mt-1.5 text-sm text-zinc-400 leading-relaxed">
              We only email when a newly verified Canadian offer clears your net-profit threshold. No newsletters, no affiliate blasts.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={status === "submitting"}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60 transition-colors cursor-pointer shrink-0"
              >
                {status === "submitting" ? "Saving..." : "Alert Me"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-300">
              <label className="flex items-center gap-2">
                <span className="text-zinc-400">Min net gain:</span>
                <select
                  value={minNetBonus}
                  onChange={(e) => setMinNetBonus(Number(e.target.value))}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs font-semibold text-white"
                >
                  <option value={150}>$150+</option>
                  <option value={200}>$200+</option>
                  <option value={350}>$350+</option>
                  <option value={500}>$500+</option>
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lowFrictionOnly}
                  onChange={(e) => setLowFrictionOnly(e.target.checked)}
                  className="rounded accent-emerald-500"
                />
                Low-friction deals only
              </label>
            </div>

            {status === "success" && (
              <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {message}
              </p>
            )}
            {status === "error" && (
              <p className="text-xs font-medium text-rose-400">{message}</p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}
