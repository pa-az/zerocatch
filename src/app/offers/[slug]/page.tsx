import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { loadOfferBySlug } from "@/lib/catalog";
import { OfferDetailView } from "@/components/OfferDetailView";

export const dynamic = "force-dynamic";

export default async function OfferDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const offer = loadOfferBySlug(slug);

  if (!offer) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-6 sm:px-6 sm:pt-14 space-y-6 sm:space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All offers
      </Link>

      <OfferDetailView offer={offer} />
    </div>
  );
}
