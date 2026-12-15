import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PromoAnalyzer } from "@/components/PromoAnalyzer";

export const metadata: Metadata = {
  title: "Check a Promo",
  description:
    "Paste any Canadian bank, brokerage, or fintech promo link or fine print to see its true net cash value, friction score, and red flags.",
  alternates: {
    canonical: "/check",
  },
  openGraph: {
    title: "Check a Promo | ZeroCatch",
    description:
      "Paste any Canadian bank, brokerage, or fintech promo link or fine print to see its true net cash value, friction score, and red flags.",
    url: "/check",
  },
};

export default function CheckPromoPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-7 pb-6 sm:px-6 sm:pt-14 space-y-6 sm:space-y-8">
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All offers
        </Link>

        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ink)]">
            Check a promo
          </h1>
          <p className="text-[15px] text-[var(--ink-secondary)]">
            Paste an official offer link or copy from an ad or email to see the real net value and strings attached.
          </p>
        </div>
      </div>

      <PromoAnalyzer />
    </div>
  );
}
