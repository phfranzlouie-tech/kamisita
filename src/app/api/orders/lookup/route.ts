import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, orders } from "@/db";

export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const ref = String(b?.ref ?? "").trim().toUpperCase();
  const phone = String(b?.contact ?? "").replace(/\D/g, "").slice(-10);
  const [o] = await db.select().from(orders).where(eq(orders.ref, ref));
  if (!o || phone.length < 10 || o.contact.replace(/\D/g, "").slice(-10) !== phone) {
    return NextResponse.json({ error: "No order matches that reference and number." }, { status: 404 });
  }
  return NextResponse.json({ ref: o.ref, token: o.accessToken });
}
