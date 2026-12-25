import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { loadOfferBySlug, loadOffersCatalog } from "@/lib/catalog";
import { scoreOffer } from "@/lib/scoring";
import { categoryLabel, formatCAD } from "@/components/OfferBadges";
import { OfferDetailView } from "@/components/OfferDetailView";
import type { OfferCategory, RawOfferTerms, ScoredOffer } from "@/lib/types";

export const dynamic = "force-dynamic";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://zerocatch.vercel.app"
).replace(/\/$/, "");

function formatNet(amount: number): string {
  const rounded = Math.round(amount);
  return rounded < 0 ? `-$${Math.abs(rounded)}` : `$${rounded}`;
}

function sameCategoryGroup(a: OfferCategory, b: OfferCategory): boolean {
  const banking: OfferCategory[] = ["chequing", "savings", "bundle"];
  if (banking.includes(a) && banking.includes(b)) return true;
  return a === b;
}

function buildOfferFaqs(offer: RawOfferTerms, scored: ScoredOffer) {
  const { breakdown } = scored;
  const net = formatCAD(breakdown.trueNetValue);
  const headline = formatCAD(offer.headlineBonus);
  const hourly = formatCAD(scored.effectiveHourlyRate);

  const creditAnswer =
    offer.creditImpact === "hard"
      ? `Yes, this offer can trigger a hard credit check because it bundles a credit card or postpaid check, which may cause a small temporary dip in your credit score.`
      : offer.creditImpact === "soft"
        ? `No impact. ${offer.institution} uses a soft inquiry for identity verification on this account, which does not affect your credit score.`
        : offer.creditImpact === "none"
          ? `No credit check is required for this offer, so it does not affect your credit score.`
          : `The promo summary does not explicitly specify whether a soft or hard pull applies; confirm on ${offer.institution}'s application page before submitting.`;

  const feeDetail =
    offer.monthlyFee === 0
      ? `There is a $0 monthly fee.`
      : offer.feeWaiverMinBalance !== null
        ? `The account charges $${offer.monthlyFee.toFixed(2)}/month unless waived by holding ${formatCAD(offer.feeWaiverMinBalance)} (or during any ${offer.introFeeFreeMonths}-month intro waiver).`
        : `The account charges $${offer.monthlyFee.toFixed(2)}/month during the hold period.`;

  return [
    {
      question: `Is the ${offer.institution} ${offer.accountName} ${headline} offer worth it?`,
      answer: `ZeroCatch rates it "${scored.verdict}" with a true net profit of ${net} (about ${hourly}/hr over ~${scored.estimatedMinutes} minutes of setup) after deducting ${formatCAD(breakdown.totalFees)} in fees and ${formatCAD(breakdown.opportunityCost)} in lost savings interest.`,
    },
    {
      question: `What is the catch with this ${offer.institution} promotion?`,
      answer: `${feeDetail} ${breakdown.strategyExplanation} ${offer.newCustomersOnly ? "This offer is limited to new customers." : ""}`.trim(),
    },
    {
      question: `Does opening the ${offer.institution} ${offer.accountName} affect my credit score?`,
      answer: creditAnswer,
    },
    {
      question: `When can I close or switch after earning the ${offer.institution} bonus?`,
      answer: `${offer.exitInstruction} (Recommended safe exit window: ~${scored.recommendedExitMonths} months.)`,
    },
  ];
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

  const scored = scoreOffer(offer);
  const faqs = buildOfferFaqs(offer, scored);
  const related = loadOffersCatalog()
    .offers.filter(
      (o) =>
        o.slug !== offer.slug &&
        o.headlineBonus > 0 &&
        sameCategoryGroup(o.category, offer.category)
    )
    .map((o) => scoreOffer(o))
    .sort((a, b) => b.breakdown.trueNetValue - a.breakdown.trueNetValue)
    .slice(0, 4);

  const jsonLd = [
    {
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
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.answer,
        },
      })),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-6 sm:px-6 sm:pt-14 space-y-6 sm:space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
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

      <section className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-7">
        <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
          Common questions
        </h2>
        <dl className="divide-y divide-[var(--border)] border-t border-[var(--border)]">
          {faqs.map((faq) => (
            <div key={faq.question} className="py-3.5 space-y-1">
              <dt className="text-sm font-semibold text-[var(--ink)]">{faq.question}</dt>
              <dd className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                {faq.answer}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {related.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
            Compare other {categoryLabel(offer.category).toLowerCase()} offers
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {related.map((item) => (
              <Link
                key={item.raw.slug}
                href={`/offers/${item.raw.slug}`}
                className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--ink)] truncate group-hover:text-[var(--accent)] transition-colors">
                    {item.raw.institution}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)] truncate">
                    {item.raw.accountName}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono-num text-sm font-bold text-[var(--accent)]">
                    {formatCAD(item.breakdown.trueNetValue)}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
