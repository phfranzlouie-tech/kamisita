import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, assets } from "@/db";
import { getSettings, num } from "@/lib/settings";
import { generateDesign } from "@/lib/ai";
import { storeBuffer } from "@/lib/storage";
import { clientHash } from "@/lib/ratelimit";

export const maxDuration = 60;

export async function POST(req: Request) {
  const s = await getSettings();
  if (s.ai_enabled !== "true") return NextResponse.json({ error: "AI design is temporarily unavailable." }, { status: 503 });
  const body = await req.json().catch(() => null);
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (prompt.length < 4 || prompt.length > 400) return NextResponse.json({ error: "Describe your design in 4–400 characters." }, { status: 400 });

  const ipHash = await clientHash();
  const since = new Date(Date.now() - 3600_000);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(assets)
    .where(and(eq(assets.kind, "ai"), eq(assets.ipHash, ipHash), gt(assets.createdAt, since)));
  const limit = num(s.ai_hourly_limit) || 8;
  if (n >= limit) return NextResponse.json({ error: `You've reached the limit of ${limit} designs per hour. Please try again later.` }, { status: 429 });

  try {
    const png = await generateDesign(prompt);
    const url = await storeBuffer(png, "ai");
    const [row] = await db.insert(assets).values({ kind: "ai", url, prompt, ipHash }).returning();
    return NextResponse.json({ assetId: row.id, url, remaining: limit - n - 1 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
