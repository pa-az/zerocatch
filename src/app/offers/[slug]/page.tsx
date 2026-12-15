import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { loadOfferBySlug } from "@/lib/catalog";
import { scoreOffer } from "@/lib/scoring";
import { OfferDetailView } from "@/components/OfferDetailView";

export const dynamic = "force-dynamic";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://zerocatch.vercel.app"
).replace(/\/$/, "");

function formatNet(amount: number): string {
  const rounded = Math.round(amount);
  return rounded < 0 ? `-$${Math.abs(rounded)}` : `$${rounded}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const offer = loadOfferBySlug(slug);

  if (!offer) {
    return {
      title: "Offer not found",
    };
  }

  const scored = scoreOffer(offer);
  const netLabel = formatNet(scored.breakdown.trueNetValue);
  const title = `${offer.title} — ${netLabel} True Net`;
  const description = `${offer.institution} ${offer.accountName}: ${scored.verdict} (${netLabel} true net after fees & lockups, ~${formatNet(scored.effectiveHourlyRate)}/hr, ${scored.frictionScore}/100 friction). ${offer.summary}`;
  const url = `/offers/${offer.slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: "article",
      title: `${title} | ZeroCatch`,
      description,
      url,
    },
    twitter: {
      card: "summary",
      title: `${title} | ZeroCatch`,
      description,
    },
  };
}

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

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Offers",
        item: SITE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: offer.title,
        item: `${SITE_URL}/offers/${offer.slug}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-6 sm:px-6 sm:pt-14 space-y-6 sm:space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />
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
