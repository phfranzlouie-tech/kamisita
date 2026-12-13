import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, assets } from "@/db";
import { storeImage } from "@/lib/storage";
import { clientHash } from "@/lib/ratelimit";

// kind=upload (artwork) or kind=receipt (payment proof)
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const kind = form?.get("kind");
  if (!(file instanceof File) || (kind !== "upload" && kind !== "receipt")) return NextResponse.json({ error: "Invalid upload." }, { status: 400 });

  const ipHash = await clientHash();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(assets)
    .where(and(eq(assets.ipHash, ipHash), gt(assets.createdAt, new Date(Date.now() - 3600_000)), eq(assets.kind, kind)));
  if (n >= 30) return NextResponse.json({ error: "Too many uploads. Please try again later." }, { status: 429 });

  try {
    const url = await storeImage(file, kind === "receipt" ? "receipts" : "uploads", { maxDim: kind === "receipt" ? 1800 : 3000 });
    const [row] = await db.insert(assets).values({ kind, url, ipHash }).returning();
    return NextResponse.json({ assetId: row.id, url });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
