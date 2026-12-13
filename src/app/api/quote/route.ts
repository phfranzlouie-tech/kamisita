import { NextResponse } from "next/server";
import { z } from "zod";
import { itemSchema, priceItems, shippingFor } from "@/lib/pricing";

const schema = z.object({ items: z.array(itemSchema).min(1).max(20), locationId: z.number().int().optional() });

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid cart." }, { status: 400 });
  try {
    const priced = await priceItems(parsed.data.items);
    const subtotal = priced.reduce((n, p) => n + p.lineTotal, 0);
    const loc = parsed.data.locationId ? await shippingFor(parsed.data.locationId) : null;
    const shipping = loc?.fee ?? null;
    return NextResponse.json({
      items: priced.map((p) => ({ unitPrice: p.unitPrice, lineTotal: p.lineTotal, breakdown: p.breakdown })),
      subtotal, shipping, total: subtotal + (shipping ?? 0),
    });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
