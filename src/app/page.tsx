import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loadOffersCatalog, loadScanLog } from "@/lib/catalog";
import { HeroRealityCard } from "@/components/HeroRealityCard";
import { OfferRadar } from "@/components/OfferRadar";
import { AlertSignup } from "@/components/AlertSignup";
import { ScanTransparency } from "@/components/ScanTransparency";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const catalog = loadOffersCatalog();
  const scanLog = loadScanLog();

  return (
    <div className="mx-auto max-w-4xl px-4 pt-7 pb-6 sm:px-6 sm:pt-14 space-y-9 sm:space-y-12">
      {/* Option A Hero: Bold Geometric Sans + Interactive Ad vs. Fine Print Card */}
      <header className="grid gap-6 sm:gap-8 md:grid-cols-[1.05fr_0.95fr] md:items-center">
        <div className="space-y-2.5 sm:space-y-3.5">
          <h1 className="text-[32px] sm:text-[46px] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--ink)]">
            Real cash,
            <br />
            minus the catch.
          </h1>
          <p className="max-w-md text-[14px] sm:text-[15px] leading-relaxed text-[var(--ink-secondary)]">
            Canadian bank, brokerage, telecom, and fintech promos ranked by true net payout.
          </p>
        </div>

        <HeroRealityCard />
      </header>

      {/* Category Picker -> Clean Offer Ledger */}
      <OfferRadar offers={catalog.offers} />

      {/* Quiet link to dedicated fine-print checker */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[var(--border)] pt-6 text-[13px]">
        <p className="text-[var(--ink-secondary)]">
          Spotted an ad or email offer not listed above?
        </p>
        <Link
          href="/check"
          className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] hover:text-[var(--accent)] transition-colors"
        >
          <span>Check any promo&apos;s fine print</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Inline subtle alert bar */}
      <AlertSignup />

      {/* Honest Credit Score Note */}
      <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
        <span className="font-semibold text-[var(--ink-secondary)]">
          Does this affect your credit score?
        </span>{" "}
        Usually no. Opening a standalone chequing, savings, brokerage, or prepaid account in Canada only uses a soft check (or none at all), which does not impact your credit score. Offers marked{" "}
        <span className="font-semibold text-[var(--ink-secondary)]">Hard pull</span>{" "}
        bundle a credit card or postpaid check that can cause a small, temporary dip.
      </p>

      {/* Quiet collapsible sources log */}
      <ScanTransparency entries={scanLog} />
    </div>
  );
}
