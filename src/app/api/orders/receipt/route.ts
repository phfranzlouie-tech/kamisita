import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, orders, orderEvents, assets } from "@/db";

// Customer attaches a receipt to an existing order (needs the order's secret token).
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const [o] = await db.select().from(orders).where(eq(orders.ref, String(b?.ref ?? "")));
  if (!o || o.accessToken !== b?.token) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (o.paymentStatus === "verified") return NextResponse.json({ error: "Payment is already verified." }, { status: 400 });
  const [a] = await db.select().from(assets).where(and(eq(assets.id, Number(b?.assetId)), eq(assets.kind, "receipt")));
  if (!a) return NextResponse.json({ error: "Receipt not found." }, { status: 400 });
  await db.update(orders).set({
    receiptAssetId: a.id, paymentStatus: "submitted", updatedAt: new Date(),
    status: o.status === "pending_payment" ? "payment_verification" : o.status,
    paymentReference: b?.paymentReference ? String(b.paymentReference).slice(0, 60) : o.paymentReference,
  }).where(eq(orders.id, o.id));
  await db.insert(orderEvents).values({ orderId: o.id, status: "payment_verification", message: "Receipt received. We'll verify your payment shortly." });
  return NextResponse.json({ ok: true });
}
