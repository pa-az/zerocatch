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
    <section id="alerts" className="scroll-mt-24 rounded-2xl border border-[#e6eaf0] bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[15px] font-semibold text-[#111113]">
            Email me when a new deal drops
          </h2>
          <p className="mt-0.5 text-xs text-[#68686f]">
            Only sent for low-catch offers above your threshold.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Minimum net gain"
            value={minNetBonus}
            onChange={(e) => setMinNetBonus(Number(e.target.value))}
            className="rounded-lg border border-[#d8d8de] bg-white px-2.5 py-2 text-xs text-[#111113] focus:border-[#111113] focus:outline-none"
          >
            <option value={150}>$150+ net</option>
            <option value={200}>$200+ net</option>
            <option value={350}>$350+ net</option>
            <option value={500}>$500+ net</option>
          </select>

          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border border-[#d8d8de] bg-white px-3 py-2 text-xs text-[#111113] placeholder:text-[#9a9aa2] focus:border-[#111113] focus:outline-none sm:w-52"
          />

          <button
            type="submit"
            disabled={status === "submitting"}
            className="rounded-lg bg-[#111113] px-4 py-2 text-xs font-medium text-white hover:bg-[#2a2a2e] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {status === "submitting" ? "Saving..." : "Notify me"}
          </button>
        </form>
      </div>

      {status === "success" && (
        <p className="mt-2.5 text-xs text-[#157a47]">{message}</p>
      )}
      {status === "error" && (
        <p className="mt-2.5 text-xs text-rose-600">{message}</p>
      )}
    </section>
  );
}
