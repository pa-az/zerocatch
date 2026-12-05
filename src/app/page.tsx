import { loadOffersCatalog, loadScanLog } from "@/lib/catalog";
import { OfferRadar } from "@/components/OfferRadar";
import { PromoAnalyzer } from "@/components/PromoAnalyzer";
import { AlertSignup } from "@/components/AlertSignup";
import { ScanTransparency } from "@/components/ScanTransparency";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const catalog = loadOffersCatalog();
  const scanLog = loadScanLog();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-12">
      {/* Hero */}
      <section className="max-w-3xl space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
          Canadian Bank &amp; Brokerage Offer Radar
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-zinc-950 leading-[1.1]">
          Free-money promos, stripped of the fine-print traps.
        </h1>
        <p className="text-base sm:text-lg text-zinc-600 leading-relaxed">
          Banks advertise <span className="font-semibold text-zinc-900">&ldquo;Get $600 cash&rdquo;</span> and hide the monthly fees, cash lockups, and 12-month clawbacks in a PDF. ZeroCatch tracks official Canadian promo pages, calculates your{" "}
          <span className="font-semibold text-emerald-800">true net profit</span>, and gives you a step-by-step exit playbook.
        </p>
      </section>

      {/* Main Interactive Radar */}
      <OfferRadar offers={catalog.offers} generatedAt={catalog.generatedAt} />

      {/* Live Custom Promo Analyzer */}
      <PromoAnalyzer />

      {/* How ZeroCatch Scores */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">01 · Real Math</p>
          <h3 className="mt-1.5 text-base font-bold text-zinc-900">Fees &amp; HISA drag deducted</h3>
          <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
            Locking $4,000 in a 0% chequing account for a year isn&apos;t free—it costs ~$140 in lost savings interest. We compare fee-waiver vs. paying the monthly fee automatically.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">02 · Friction Score</p>
          <h3 className="mt-1.5 text-base font-bold text-zinc-900">Strings ranked 0–100</h3>
          <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
            Direct deposits, bill payments, clawback periods, bundled credit cards, and hard credit pulls are weighted transparently so you can filter for effortless wins.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">03 · Clean Exit</p>
          <h3 className="mt-1.5 text-base font-bold text-zinc-900">Calendar reminders built in</h3>
          <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
            Every offer includes a checklist and a one-click <code className="rounded bg-zinc-100 px-1 py-0.5">.ics</code> calendar file so you remember to verify payout and close/downgrade safely.
          </p>
        </div>
      </section>

      {/* Alert Signup */}
      <AlertSignup />

      {/* Watcher Transparency Log */}
      <ScanTransparency entries={scanLog} />
    </div>
  );
}
