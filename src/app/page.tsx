import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loadOffersCatalog, loadScanLog } from "@/lib/catalog";
import { OfferRadar } from "@/components/OfferRadar";
import { AlertSignup } from "@/components/AlertSignup";
import { ScanTransparency } from "@/components/ScanTransparency";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const catalog = loadOffersCatalog();
  const scanLog = loadScanLog();

  return (
    <div className="mx-auto max-w-4xl px-5 pt-12 pb-6 sm:px-6 sm:pt-16 space-y-12">
      {/* Calm, understated Hero */}
      <header className="max-w-xl space-y-2.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111113]">
          Bank offers, after the fine print.
        </h1>
        <p className="text-[15px] leading-relaxed text-[#68686f]">
          Real net profit on Canadian sign-up bonuses once monthly fees, cash lockup, and clawback windows are deducted.
        </p>
      </header>

      {/* Single-column sleek offer ledger */}
      <OfferRadar offers={catalog.offers} />

      {/* Subtle link to dedicated fine-print checker */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t border-[#ebebee] pt-6 text-[13px]">
        <p className="text-[#68686f]">
          Spotted an ad or email offer not listed above?
        </p>
        <Link
          href="/check"
          className="inline-flex items-center gap-1 font-medium text-[#111113] hover:text-[#157a47] transition-colors"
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
