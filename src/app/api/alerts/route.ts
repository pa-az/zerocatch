import { NextResponse } from "next/server";
import { z } from "zod";
import { saveSubscriber } from "@/lib/catalog";
import { checkRateLimit, getClientIp } from "@/lib/security";

const AlertSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  minNetBonus: z.number().min(50).max(2000).default(200),
  lowFrictionOnly: z.boolean().default(true),
});

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rate = checkRateLimit(`alerts:${ip}`, 10, 60 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const json = await req.json();
    const parsed = AlertSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid signup." },
        { status: 400 }
      );
    }

    const result = saveSubscriber(parsed.data);
    return NextResponse.json({
      ok: true,
      alreadySubscribed: result.alreadySubscribed,
      message: result.alreadySubscribed
        ? "Alert preferences updated."
        : "You're on the radar! We'll alert you when matching offers drop.",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not save alert signup.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
