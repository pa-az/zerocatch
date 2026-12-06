import type { FrictionLabel, OfferCategory, VerdictLabel } from "@/lib/types";

export function formatCAD(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString("en-CA")}`;
}

export function VerdictText({ verdict }: { verdict: VerdictLabel }) {
  const config: Record<VerdictLabel, { label: string; className: string }> = {
    "Strong Yes": { label: "Easy win", className: "text-[var(--accent)]" },
    "Worth It": { label: "Worth it", className: "text-[var(--ink)]" },
    Situational: { label: "Conditional", className: "text-[var(--ink-secondary)]" },
    Skip: { label: "Skip", className: "text-[var(--ink-muted)]" },
  };
  const { label, className } = config[verdict];
  return <span className={`text-xs font-semibold ${className}`}>{label}</span>;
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
}: {
  institution: string;
  color?: string;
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
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--pill-bg)] font-mono-num text-[11px] font-semibold tracking-tight text-[var(--ink)]"
    >
      {code}
    </span>
  );
}

/**
 * Minimal circular Ease Ring (100 - frictionScore): fuller emerald ring = fewer catches.
 */
export function EaseRing({
  frictionScore,
  size = 38,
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

  const isEasy = ease >= 55;
  const isMod = ease >= 35 && ease < 55;
  const strokeColor = isEasy
    ? "var(--accent)"
    : isMod
      ? "var(--ink-secondary)"
      : "var(--ink-muted)";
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
            stroke="var(--ring-track)"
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
        <span className="absolute font-mono-num text-[11px] font-semibold text-[var(--ink)]">
          {ease}
        </span>
      </div>

      {showLabel && (
        <span className="text-xs font-medium text-[var(--ink-secondary)]">
          {shortTag}
        </span>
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
