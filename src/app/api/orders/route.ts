import { NextResponse } from "next/server";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db, orders, orderItems, orderEvents, assets, locations } from "@/db";
import { itemSchema, priceItems, shippingFor } from "@/lib/pricing";

const schema = z.object({
  items: z.array(itemSchema).min(1).max(20),
  fullName: z.string().trim().min(2).max(100),
  contact: z.string().trim().regex(/^(\+?63|0)9\d{9}$/, "Enter a valid PH mobile number (e.g. 09171234567)"),
  locationId: z.number().int(),
  barangay: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5).max(300),
  receiptAssetId: z.number().int().optional(),
  paymentReference: z.string().trim().max(60).optional(),
  customerNote: z.string().trim().max(500).optional(),
  expectedTotal: z.number().int(), // shown to the customer; rejected if it no longer matches
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid order." }, { status: 400 });
  const d = parsed.data;
  try {
    const loc = await shippingFor(d.locationId);
    if (!loc) return NextResponse.json({ error: "Delivery location is not available." }, { status: 400 });
    const priced = await priceItems(d.items);
    const subtotal = priced.reduce((n, p) => n + p.lineTotal, 0);
    const total = subtotal + loc.fee;
    if (total !== d.expectedTotal) return NextResponse.json({ error: "Prices were updated. Please review your new total and try again.", total }, { status: 409 });

    let receiptId: number | null = null;
    if (d.receiptAssetId) {
      const [r] = await db.select().from(assets).where(and(eq(assets.id, d.receiptAssetId), eq(assets.kind, "receipt")));
      if (!r) return NextResponse.json({ error: "Receipt upload not found." }, { status: 400 });
      receiptId = r.id;
    }

    const ref = "KB-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + randomBytes(3).toString("hex").toUpperCase();
    const token = randomBytes(16).toString("hex");
    const status = receiptId ? "payment_verification" : "pending_payment";
    const [order] = await db.insert(orders).values({
      ref, accessToken: token, status, paymentStatus: receiptId ? "submitted" : "unpaid",
      fullName: d.fullName, contact: d.contact.replace(/\s/g, ""), province: "Bohol",
      municipality: loc.name, barangay: d.barangay, address: d.address,
      subtotal, shippingFee: loc.fee, total, receiptAssetId: receiptId,
      paymentReference: d.paymentReference || null, customerNote: d.customerNote || null,
    }).returning();
    await db.insert(orderItems).values(priced.map((p) => ({
      orderId: order.id, source: p.input.source, designId: p.input.designId ?? null, designAssetId: p.input.assetId ?? null,
      designUrl: p.designUrl, designTitle: p.designTitle, shirtTypeName: p.shirtTypeName, shape: p.shape,
      colorName: p.colorName, colorHex: p.colorHex, sizeName: p.sizeName, materialName: p.materialName,
      placements: p.placements, instructions: p.input.instructions || null, handcrafted: p.input.handcrafted && p.input.source !== "catalog",
      quantity: p.input.quantity, unitPrice: p.unitPrice, breakdown: p.breakdown,
    })));
    await db.insert(orderEvents).values({ orderId: order.id, status, message: receiptId ? "Order received. We'll verify your payment shortly." : "Order received. Waiting for your payment." });
    return NextResponse.json({ ref, token });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
