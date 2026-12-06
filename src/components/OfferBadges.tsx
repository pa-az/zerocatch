import type { FrictionLabel, OfferCategory, VerdictLabel } from "@/lib/types";

export function formatCAD(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString("en-CA")}`;
}

export function VerdictText({ verdict }: { verdict: VerdictLabel }) {
  const config: Record<VerdictLabel, { label: string; className: string }> = {
    "Strong Yes": { label: "Easy win", className: "text-[#0d6e46]" },
    "Worth It": { label: "Worth it", className: "text-[#141413]" },
    Situational: { label: "Conditional", className: "text-[#57534e]" },
    Skip: { label: "Skip", className: "text-[#8c867c]" },
  };
  const { label, className } = config[verdict];
  return <span className={`text-xs font-medium ${className}`}>{label}</span>;
}

const MONOGRAMS: Record<string, string> = {
  CIBC: "CIBC",
  "TD Canada Trust": "TD",
  "RBC Royal Bank": "RBC",
  BMO: "BMO",
  Scotiabank: "BNS",
  "Simplii Financial": "SM",
  Tangerine: "TN",
  "EQ Bank": "EQ",
  Wealthsimple: "WS",
  Questrade: "QT",
  "Freedom Mobile": "FM",
  Fizz: "FZ",
  "Public Mobile": "PM",
  oxio: "OX",
  KOHO: "KH",
  "Neo Financial": "NEO",
  "Rakuten Canada": "RK",
};

export function InstitutionMonogram({
  institution,
  color,
}: {
  institution: string;
  color: string;
}) {
  const code =
    MONOGRAMS[institution] ??
    institution
      .replace(/[^A-Za-z0-9 ]/g, "")
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 3)
      .toUpperCase();

  return (
    <span
      aria-hidden="true"
      className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e3dfd6] bg-[#f6f4ef] font-mono-num text-[10px] font-semibold tracking-tight text-[#141413]"
    >
      <span
        className="absolute left-0 top-2 bottom-2 w-[2.5px] rounded-r-full"
        style={{ backgroundColor: color }}
      />
      {code}
    </span>
  );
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
  const strokeWidth = 2.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (ease / 100) * circumference;

  const strokeColor =
    ease >= 55 ? "#0d6e46" : ease >= 35 ? "#57534e" : "#a8a29e";
  const textColor =
    ease >= 55 ? "text-[#0d6e46]" : ease >= 35 ? "text-[#57534e]" : "text-[#8c867c]";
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
            stroke="#e6e2d8"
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
          className={`absolute font-mono-num text-[10px] font-medium ${textColor}`}
        >
          {ease}
        </span>
      </div>

      {showLabel && (
        <span className="text-xs text-[#57534e]">{shortTag}</span>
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
