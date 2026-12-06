import type { FrictionLabel, OfferCategory, VerdictLabel } from "@/lib/types";

export function formatCAD(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString("en-CA")}`;
}

export function VerdictText({ verdict }: { verdict: VerdictLabel }) {
  const config: Record<VerdictLabel, { label: string; className: string }> = {
    "Strong Yes": { label: "Easy win", className: "text-[#0d8a58]" },
    "Worth It": { label: "Worth it", className: "text-[#0f172a]" },
    Situational: { label: "Conditional", className: "text-[#475569]" },
    Skip: { label: "Skip", className: "text-[#94a3b8]" },
  };
  const { label, className } = config[verdict];
  return <span className={`text-xs font-semibold ${className}`}>{label}</span>;
}

/**
 * Minimal circular Ease Ring (100 - frictionScore): fuller green ring = fewer catches.
 */
export function EaseRing({
  frictionScore,
  size = 34,
  showLabel = false,
}: {
  frictionScore: number;
  label?: FrictionLabel;
  size?: number;
  showLabel?: boolean;
}) {
  const ease = Math.max(0, Math.min(100, Math.round(100 - frictionScore)));
  const strokeWidth = 2.75;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (ease / 100) * circumference;

  const strokeColor =
    ease >= 55 ? "#0d8a58" : ease >= 35 ? "#475569" : "#94a3b8";
  const textColor =
    ease >= 55 ? "text-[#0d8a58]" : ease >= 35 ? "text-[#334155]" : "text-[#64748b]";
  const shortTag = ease >= 65 ? "Easy" : ease >= 45 ? "Moderate" : "Heavy";

  return (
    <div
      className="inline-flex items-center gap-2"
      title={`Ease score ${ease}/100 (higher means fewer strings attached)`}
    >
      <div
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#e6eaf0"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span
          className={`absolute text-[10px] font-semibold tabular-nums ${textColor}`}
        >
          {ease}
        </span>
      </div>

      {showLabel && (
        <span className="text-xs text-[#64748b]">{shortTag}</span>
      )}
    </div>
  );
}

export function categoryLabel(category: OfferCategory): string {
  switch (category) {
    case "chequing":
      return "Chequing";
    case "savings":
      return "Savings";
    case "brokerage":
      return "Brokerage";
    case "bundle":
      return "Bundle";
    case "telecom":
      return "Telecom & Internet";
    case "fintech":
      return "Fintech & Cashback";
  }
}
