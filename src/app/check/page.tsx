import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PromoAnalyzer } from "@/components/PromoAnalyzer";

export default function CheckPromoPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-10 pb-6 sm:px-6 sm:pt-14 space-y-8">
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#68686f] hover:text-[#111113] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All offers
        </Link>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111113]">
            Check a promo
          </h1>
          <p className="text-[15px] text-[#68686f]">
            Paste an official offer link or copy from an ad or email to see the real net value and strings attached.
          </p>
        </div>
      </div>

      <PromoAnalyzer />
    </div>
  );
}
