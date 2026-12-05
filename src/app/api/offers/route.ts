import { NextResponse } from "next/server";
import { loadOffersCatalog } from "@/lib/catalog";
import { scoreOffer } from "@/lib/scoring";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const hisaRate = Math.min(0.15, Math.max(0, Number(searchParams.get("hisaRate") ?? "0.035") || 0.035));
  const avoidCashLockup = searchParams.get("avoidCashLockup") === "true";

  const catalog = loadOffersCatalog();
  const scored = catalog.offers
    .map((offer) => scoreOffer(offer, { hisaRate, avoidCashLockup }))
    .sort((a, b) => b.breakdown.trueNetValue - a.breakdown.trueNetValue);

  return NextResponse.json({
    generatedAt: catalog.generatedAt,
    country: catalog.country,
    preferences: { hisaRate, avoidCashLockup },
    offers: scored,
  });
}
