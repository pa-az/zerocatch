"use client";

import { useState } from "react";

export function AlertSignup() {
  const [email, setEmail] = useState("");
  const [minNetBonus, setMinNetBonus] = useState(200);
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
        body: JSON.stringify({ email, minNetBonus, lowFrictionOnly: true }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not save.");
      setStatus("success");
      setMessage(data.message || "Saved.");
      setEmail("");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <section
      id="alerts"
      className="scroll-mt-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-[var(--ink)]">
            Get notified when a real deal drops
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Only sent for low-catch Canadian offers above your threshold.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--surface-alt)] px-3 py-2.5 sm:py-2 text-base sm:text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none sm:w-52"
          />

          <div className="grid grid-cols-2 sm:flex gap-2">
            <select
              aria-label="Minimum net gain"
              value={minNetBonus}
              onChange={(e) => setMinNetBonus(Number(e.target.value))}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface-alt)] px-3 py-2.5 sm:py-2 font-mono-num text-sm sm:text-xs font-medium text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value={150}>$150+ net</option>
              <option value={200}>$200+ net</option>
              <option value={350}>$350+ net</option>
              <option value={500}>$500+ net</option>
            </select>

            <button
              type="submit"
              disabled={status === "submitting"}
              className="rounded-lg bg-[var(--btn-bg)] px-4 py-2.5 sm:py-2 text-xs font-semibold text-[var(--btn-ink)] hover:bg-[var(--btn-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {status === "submitting" ? "Saving..." : "Notify me"}
            </button>
          </div>
        </form>
      </div>

      {status === "success" && (
        <p className="mt-2.5 text-xs font-medium text-[var(--accent)]">{message}</p>
      )}
      {status === "error" && (
        <p className="mt-2.5 text-xs font-medium text-rose-500">{message}</p>
      )}
    </section>
  );
}
