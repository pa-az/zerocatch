import type { FrictionLabel, OfferCategory, VerdictLabel } from "@/lib/types";

export function formatCAD(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${Math.abs(Math.round(amount)).toLocaleString("en-CA")}`;
}

export function VerdictText({ verdict }: { verdict: VerdictLabel }) {
  const config: Record<VerdictLabel, { label: string; className: string }> = {
    "Strong Yes": { label: "Easy win", className: "text-[#157a47]" },
    "Worth It": { label: "Worth it", className: "text-[#111113]" },
    Situational: { label: "Conditional", className: "text-[#68686f]" },
    Skip: { label: "Skip", className: "text-[#9a9aa2]" },
  };
  const { label, className } = config[verdict];
  return <span className={`text-xs font-medium ${className}`}>{label}</span>;
}

export function FrictionText({
  label,
}: {
  score?: number;
  label: FrictionLabel;
}) {
  const map: Record<FrictionLabel, { text: string; tone: string }> = {
    "Very Low": { text: "Minimal catch", tone: "text-[#157a47]" },
    Low: { text: "Low catch", tone: "text-[#157a47]" },
    Moderate: { text: "Moderate catch", tone: "text-[#68686f]" },
    High: { text: "Heavy catch", tone: "text-[#9a9aa2]" },
  };
  const item = map[label];
  return <span className={`text-xs ${item.tone}`}>{item.text}</span>;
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
  }
}
