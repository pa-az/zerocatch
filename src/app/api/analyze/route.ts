import { NextResponse } from "next/server";
import { z } from "zod";
import { analyzeOffer } from "@/lib/analyzer";
import { scoreOffer } from "@/lib/scoring";

const AnalyzeRequestSchema = z
  .object({
    url: z.string().trim().url().optional().or(z.literal("")),
    text: z.string().trim().max(40_000).optional().or(z.literal("")),
    hisaRate: z.number().min(0).max(0.15).optional(),
    avoidCashLockup: z.boolean().optional(),
  })
  .refine((data) => Boolean(data.url) || Boolean(data.text && data.text.length >= 40), {
    message: "Provide an official promo URL or paste at least 40 characters of offer terms.",
  });

export async function POST(req: Request) {
  try {
    const json = await req.json();
    const parsed = AnalyzeRequestSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input." },
        { status: 400 }
      );
    }

    const { url, text, hisaRate = 0.035, avoidCashLockup = false } = parsed.data;
    const { offer } = await analyzeOffer({
      url: url || undefined,
      text: text || undefined,
    });
    const scored = scoreOffer(offer, { hisaRate, avoidCashLockup });
    return NextResponse.json({ scored });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to analyze promo.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
