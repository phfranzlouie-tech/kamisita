import Link from "next/link";
import { asc, eq, min } from "drizzle-orm";
import { db, designs, shirtTypes } from "@/db";
import { peso } from "@/lib/constants";

export const metadata = { title: "Ready-made designs" };

export default async function Shop({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const all = await db.select().from(designs).where(eq(designs.active, true)).orderBy(asc(designs.id));
  const [{ base }] = await db.select({ base: min(shirtTypes.basePrice) }).from(shirtTypes).where(eq(shirtTypes.active, true));
  const collections = [...new Set(all.map((d) => d.collection))];
  const list = c ? all.filter((d) => d.collection === c) : all;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-4xl font-bold text-forest">Ready-made designs</h1>
      <p className="mt-2 max-w-xl text-forest/80">Pick a design, then choose your shirt style, colour and size. Shirts from {peso(base ?? 0)}.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {[["", "All"], ...collections.map((x) => [x, x])].map(([v, l]) => (
          <Link key={v} href={v ? `/shop?c=${encodeURIComponent(v)}` : "/shop"} className={`rounded-full px-4 py-1.5 text-sm font-medium ${(c ?? "") === v ? "bg-forest text-cream" : "bg-white ring-1 ring-forest/20"}`}>{l}</Link>))}
      </div>
      <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
        {list.map((d) => (
          <Link key={d.id} href={`/studio?design=${d.id}`} className="card group overflow-hidden transition hover:-translate-y-1">
            <div className="weave bg-sand p-4">{/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.imageUrl} alt={d.title} loading="lazy" className="aspect-square w-full object-contain transition group-hover:scale-105" /></div>
            <div className="p-4"><p className="text-xs uppercase tracking-wide text-sea">{d.collection}</p>
              <h2 className="font-display text-lg font-semibold">{d.title}</h2>
              <p className="mt-1 text-sm text-clay">{d.price ? `Design +${peso(d.price)}` : "Design included"}</p></div>
          </Link>))}
        {!list.length && <p>No designs yet — check back soon.</p>}
      </div>
    </div>
  );
}
