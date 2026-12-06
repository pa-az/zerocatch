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
      className="scroll-mt-24 rounded-2xl border border-[#e3dfd6] bg-[#fdfcf9] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif-display text-2xl leading-tight text-[#141413]">
            Get notified when a real deal drops.
          </h2>
          <p className="mt-0.5 text-xs text-[#57534e]">
            Only sent for low-catch Canadian offers above your threshold.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            aria-label="Minimum net gain"
            value={minNetBonus}
            onChange={(e) => setMinNetBonus(Number(e.target.value))}
            className="rounded-full border border-[#d6d1c6] bg-[#f6f4ef] px-3 py-2 font-mono-num text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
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
            className="rounded-full border border-[#d6d1c6] bg-[#fdfcf9] px-3.5 py-2 text-xs text-[#141413] placeholder:text-[#a8a29e] focus:border-[#141413] focus:outline-none sm:w-52"
          />

          <button
            type="submit"
            disabled={status === "submitting"}
            className="rounded-full bg-[#141413] px-4 py-2 text-xs font-medium text-[#fdfcf9] hover:bg-[#2a2926] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {status === "submitting" ? "Saving..." : "Notify me"}
          </button>
        </form>
      </div>

      {status === "success" && (
        <p className="mt-2.5 text-xs text-[#0d6e46]">{message}</p>
      )}
      {status === "error" && (
        <p className="mt-2.5 text-xs text-rose-700">{message}</p>
      )}
    </section>
  );
}
