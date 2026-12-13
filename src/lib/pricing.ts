import { and, eq, inArray } from "drizzle-orm";
import { db, designs, shirtTypes, shirtColors, shirtSizes, shirtMaterials, assets, locations, type Placement } from "@/db";
import { getSettings, num } from "./settings";
import { z } from "zod";

export const placementSchema = z.object({
  area: z.enum(["front", "back", "left_sleeve", "right_sleeve"]),
  cx: z.number().min(0).max(1), cy: z.number().min(0).max(1), w: z.number().min(0.05).max(1),
});

export const itemSchema = z.object({
  source: z.enum(["catalog", "ai", "upload"]),
  designId: z.number().int().optional(),
  assetId: z.number().int().optional(),
  shirtTypeId: z.number().int(),
  colorId: z.number().int(),
  sizeId: z.number().int(),
  materialId: z.number().int().nullable().optional(),
  placements: z.array(placementSchema).min(1).max(4),
  instructions: z.string().trim().max(1000).optional(),
  handcrafted: z.boolean().default(false),
  quantity: z.number().int().min(1).max(100),
});
export type ItemInput = z.infer<typeof itemSchema>;

export type PricedItem = {
  input: ItemInput;
  designUrl: string; designTitle: string;
  shirtTypeName: string; shape: string;
  colorName: string; colorHex: string; sizeName: string; materialName: string | null;
  placements: Placement[];
  unitPrice: number; lineTotal: number;
  breakdown: { label: string; amount: number }[];
};

/** The single source of truth for prices. Never trust client-supplied amounts. */
export async function priceItems(inputs: ItemInput[]): Promise<PricedItem[]> {
  const s = await getSettings();
  const out: PricedItem[] = [];
  for (const it of inputs) {
    const [type] = await db.select().from(shirtTypes).where(and(eq(shirtTypes.id, it.shirtTypeId), eq(shirtTypes.active, true)));
    const [color] = await db.select().from(shirtColors).where(and(eq(shirtColors.id, it.colorId), eq(shirtColors.active, true)));
    const [size] = await db.select().from(shirtSizes).where(and(eq(shirtSizes.id, it.sizeId), eq(shirtSizes.active, true)));
    if (!type || !color || !size) throw new Error("A selected shirt option is no longer available.");
    let material = null as null | typeof shirtMaterials.$inferSelect;
    if (it.materialId) {
      [material] = await db.select().from(shirtMaterials).where(and(eq(shirtMaterials.id, it.materialId), eq(shirtMaterials.active, true)));
      if (!material) throw new Error("The selected material is no longer available.");
    }

    const breakdown: { label: string; amount: number }[] = [{ label: `${type.name} (base)`, amount: type.basePrice }];
    if (color.priceAdjust) breakdown.push({ label: `Color: ${color.name}`, amount: color.priceAdjust });
    if (size.priceAdjust) breakdown.push({ label: `Size ${size.name}`, amount: size.priceAdjust });
    if (material?.priceAdjust) breakdown.push({ label: `Material: ${material.name}`, amount: material.priceAdjust });

    let designUrl = "", designTitle = "";
    if (it.source === "catalog") {
      if (!it.designId) throw new Error("Pick a design.");
      const [d] = await db.select().from(designs).where(and(eq(designs.id, it.designId), eq(designs.active, true)));
      if (!d) throw new Error("That design is no longer available.");
      designUrl = d.imageUrl; designTitle = d.title;
      if (d.price) breakdown.push({ label: `Design: ${d.title}`, amount: d.price });
    } else {
      if (!it.assetId) throw new Error("Design image is missing.");
      const [a] = await db.select().from(assets).where(and(eq(assets.id, it.assetId), eq(assets.kind, it.source)));
      if (!a) throw new Error("Design image was not found.");
      designUrl = a.url; designTitle = it.source === "ai" ? "AI-generated design" : "Customer artwork";
      const fee = num(s.custom_design_fee);
      if (fee) breakdown.push({ label: it.source === "ai" ? "AI design customization" : "Custom artwork printing", amount: fee });
      if (it.handcrafted) {
        if (s.handcrafted_enabled !== "true") throw new Error("Handcrafted refinement is currently unavailable.");
        breakdown.push({ label: "Handcrafted design refinement", amount: num(s.handcrafted_fee) });
      }
    }
    const areas = new Set(it.placements.map((p) => p.area));
    if (areas.size !== it.placements.length) throw new Error("Duplicate print areas.");
    const extra = areas.size - 1;
    if (extra > 0 && num(s.extra_placement_fee)) breakdown.push({ label: `Extra print area × ${extra}`, amount: extra * num(s.extra_placement_fee) });

    const unit = breakdown.reduce((n, b) => n + b.amount, 0);
    out.push({
      input: it, designUrl, designTitle, shirtTypeName: type.name, shape: type.shape,
      colorName: color.name, colorHex: color.hex, sizeName: size.name, materialName: material?.name ?? null,
      placements: it.placements, unitPrice: unit, lineTotal: unit * it.quantity, breakdown,
    });
  }
  return out;
}

export async function shippingFor(locationId: number) {
  const [loc] = await db.select().from(locations).where(and(eq(locations.id, locationId), eq(locations.active, true)));
  return loc ?? null;
}
export { inArray };
