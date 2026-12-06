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
    <div className="mx-auto max-w-4xl px-5 pt-10 pb-6 sm:px-6 sm:pt-14 space-y-14">
      {/* Editorial Hero + Interactive "The Ad vs. After Fine Print" Visual */}
      <header className="grid gap-8 md:grid-cols-[1.15fr_0.85fr] md:items-center">
        <div className="space-y-4">
          <h1 className="font-serif-display text-4xl sm:text-[54px] leading-[1.03] tracking-tight text-[#141413]">
            Real cash,
            <br />
            <span className="italic text-[#0d6e46]">minus the catch.</span>
          </h1>
          <p className="max-w-md text-[15px] leading-relaxed text-[#57534e]">
            Canadian sign-up offers ranked by what you actually keep after monthly fees, cash lockups, and clawbacks.
          </p>
        </div>

        <HeroRealityCard />
      </header>

      {/* Category Picker -> Clean Offer Ledger */}
      <OfferRadar offers={catalog.offers} />

      {/* Quiet link to dedicated fine-print checker */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[#e3dfd6] pt-6 text-[13px]">
        <p className="text-[#57534e]">
          Spotted an ad or email offer not listed above?
        </p>
        <Link
          href="/check"
          className="inline-flex items-center gap-1 font-medium text-[#141413] hover:text-[#0d6e46] transition-colors"
        >
          <span>Check any promo&apos;s fine print</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Inline subtle alert bar */}
      <AlertSignup />

      {/* Quiet collapsible sources log */}
      <ScanTransparency entries={scanLog} />
    </div>
  );
}
