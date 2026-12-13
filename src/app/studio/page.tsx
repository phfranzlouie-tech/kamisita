import { asc, eq } from "drizzle-orm";
import { db, shirtTypes, shirtColors, shirtSizes, shirtMaterials, designs } from "@/db";
import { getSettings, num } from "@/lib/settings";
import { Studio } from "@/components/Studio";

export const metadata = { title: "Design studio" };

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string; design?: string }> }) {
  const sp = await searchParams;
  const [types, colors, sizes, materials, ds, s] = await Promise.all([
    db.select().from(shirtTypes).where(eq(shirtTypes.active, true)).orderBy(asc(shirtTypes.sort), asc(shirtTypes.id)),
    db.select().from(shirtColors).where(eq(shirtColors.active, true)).orderBy(asc(shirtColors.sort), asc(shirtColors.id)),
    db.select().from(shirtSizes).where(eq(shirtSizes.active, true)).orderBy(asc(shirtSizes.sort), asc(shirtSizes.id)),
    db.select().from(shirtMaterials).where(eq(shirtMaterials.active, true)).orderBy(asc(shirtMaterials.sort), asc(shirtMaterials.id)),
    db.select().from(designs).where(eq(designs.active, true)).orderBy(asc(designs.id)),
    getSettings(),
  ]);
  const mode = sp.mode === "ai" || sp.mode === "upload" ? sp.mode : "catalog";
  return <Studio types={types} colors={colors} sizes={sizes} materials={materials} designs={ds}
    handcraftedEnabled={s.handcrafted_enabled === "true"} handcraftedFee={num(s.handcrafted_fee)} aiEnabled={s.ai_enabled === "true"}
    initialMode={sp.design ? "catalog" : mode} initialDesignId={sp.design ? Number(sp.design) : undefined} />;
}
