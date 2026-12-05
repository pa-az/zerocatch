import type { FrictionLabel, OfferCategory, RawOfferTerms, VerdictLabel } from "@/lib/types";

export function VerdictBadge({ verdict }: { verdict: VerdictLabel }) {
  const styles: Record<VerdictLabel, string> = {
    "Strong Yes": "bg-emerald-50 text-emerald-800 border-emerald-200",
    "Worth It": "bg-teal-50 text-teal-800 border-teal-200",
    Situational: "bg-amber-50 text-amber-800 border-amber-200",
    Skip: "bg-rose-50 text-rose-800 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[verdict]}`}
    >
      {verdict}
    </span>
  );
}

export function FrictionMeter({
  score,
  label,
}: {
  score: number;
  label: FrictionLabel;
}) {
  const barColor =
    score <= 28
      ? "bg-emerald-500"
      : score <= 48
        ? "bg-teal-500"
        : score <= 68
          ? "bg-amber-500"
          : "bg-rose-500";

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-200">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${Math.max(8, score)}%` }}
        />
      </div>
      <span className="text-xs font-medium text-zinc-600 tabular-nums">
        {label} <span className="text-zinc-400">({score}/100)</span>
      </span>
    </div>
  );
}

export function CategoryPill({ category }: { category: OfferCategory }) {
  const labels: Record<OfferCategory, string> = {
    chequing: "Chequing",
    savings: "Savings",
    brokerage: "Brokerage",
    bundle: "Bundle",
  };
  return (
    <span className="inline-flex items-center rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
      {labels[category]}
    </span>
  );
}

export function VerificationBadge({
  method,
  verifiedAt,
}: {
  method: RawOfferTerms["verificationMethod"];
  verifiedAt: string;
}) {
  const labelMap: Record<RawOfferTerms["verificationMethod"], string> = {
    live_html_ai: "Live page scan",
    search_grounded_ai: "Search verified",
    curated_verified: "Verified",
    user_pasted: "Custom analysis",
  };
  const dateStr = verifiedAt.slice(0, 10);
  return (
    <span className="text-[11px] text-zinc-400">
      {labelMap[method]} · {dateStr}
    </span>
  );
}

export function formatCAD(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString("en-CA")}`;
}
