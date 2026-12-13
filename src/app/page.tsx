import Link from "next/link";
import { asc, eq, min } from "drizzle-orm";
import { db, designs, shirtTypes } from "@/db";
import { ShirtSVG } from "@/components/ShirtSVG";
import { peso } from "@/lib/constants";

export default async function Home() {
  const [feat, [{ base }]] = await Promise.all([
    db.select().from(designs).where(eq(designs.active, true)).orderBy(asc(designs.id)),
    db.select({ base: min(shirtTypes.basePrice) }).from(shirtTypes).where(eq(shirtTypes.active, true)),
  ]);
  const featured = feat.filter((d) => d.featured).slice(0, 4);
  const hero = feat[0];
  const collections = [...new Set(feat.map((d) => d.collection))].slice(0, 4);
  return (
    <>
      <section className="weave relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <p className="inline-block rounded-full bg-sun/30 px-3 py-1 text-sm font-semibold text-forest">Made for Boholanos · Delivered across Bohol</p>
            <h1 className="mt-4 font-display text-5xl font-bold leading-[1.05] text-forest md:text-6xl">Wear your <span className="text-clay">Bohol</span>.<br />Design it your way.</h1>
            <p className="mt-5 max-w-md text-lg text-forest/80">Shop island-inspired designs, describe a shirt and let AI draw it, or upload your own artwork. Pay by QR, we print and deliver to your barangay.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/shop" className="btn btn-primary">Shop designs</Link><Link href="/studio?mode=ai" className="btn btn-ghost">Create with AI</Link></div>
            <p className="mt-4 text-sm text-forest/70">Shirts from {peso(base ?? 0)} · Delivery fee shown before you pay</p>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-6 rounded-full bg-sun/40 blur-2xl" aria-hidden />
            <ShirtSVG shape="crew" color="#1f4d33" view="front" designUrl={hero?.imageUrl} placements={hero ? [{ area: "front", cx: 0.5, cy: 0.4, w: 0.9 }] : []} className="relative drop-shadow-2xl" />
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14">
          <div className="flex items-end justify-between"><h2 className="font-display text-3xl font-bold text-forest">Featured designs</h2><Link href="/shop" className="text-sm font-semibold text-clay underline">See all</Link></div>
          <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
            {featured.map((d) => (
              <Link key={d.id} href={`/studio?design=${d.id}`} className="card group overflow-hidden transition hover:-translate-y-1">
                <div className="bg-sand p-3"><ShirtSVG shape="crew" color="#ffffff" view="front" designUrl={d.imageUrl} placements={[{ area: "front", cx: 0.5, cy: 0.4, w: 0.85 }]} className="w-full transition group-hover:scale-105" /></div>
                <div className="p-3"><p className="font-display font-semibold">{d.title}</p><p className="text-sm text-clay">{d.price ? `+${peso(d.price)}` : "Included"}</p></div>
              </Link>))}
          </div>
        </section>)}

      <section className="bg-forest py-16 text-cream">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="font-display text-3xl font-bold">Create your own design</h2>
          <p className="mt-2 max-w-xl text-cream/80">Three easy ways to get a shirt that&apos;s truly yours.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {[["1", "Buy ready-made", "Pick a design from our Bohol collections. Choose style, colour and size.", "/shop", "Browse designs"],
              ["2", "Generate with AI", "Describe your idea. Regenerate until you love it, then place it on your shirt.", "/studio?mode=ai", "Open AI studio"],
              ["3", "Upload your art", "Drag, resize and position your artwork. Add printing notes for our team.", "/studio?mode=upload", "Upload artwork"]].map(([n, t, d, h, l]) => (
              <div key={n} className="rounded-2xl bg-white/10 p-6 ring-1 ring-white/15"><span className="grid h-9 w-9 place-items-center rounded-full bg-sun font-bold text-forest-deep">{n}</span>
                <h3 className="mt-4 font-display text-xl font-semibold">{t}</h3><p className="mt-1 text-sm text-cream/80">{d}</p><Link href={h} className="btn btn-primary mt-5 !py-2 text-sm">{l}</Link></div>))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="font-display text-3xl font-bold text-forest">Collections</h2>
        <div className="mt-6 flex flex-wrap gap-3">{collections.map((c) => <Link key={c} href={`/shop?c=${encodeURIComponent(c)}`} className="rounded-full bg-white px-5 py-3 font-medium ring-1 ring-forest/20 hover:bg-sand">{c}</Link>)}</div>
        <div className="mt-12 grid gap-6 text-sm sm:grid-cols-3">
          {[["Pay by QR", "Scan, pay the exact total, upload your receipt. We verify every payment by hand."], ["Delivered in Bohol", "From Tagbilaran to Ubay — shipping is shown per municipality before you pay."], ["Track your order", "Follow every step from review to production to delivery."]].map(([t, d]) => (
            <div key={t}><h3 className="font-display text-lg font-semibold text-forest">{t}</h3><p className="mt-1 text-forest/80">{d}</p></div>))}
        </div>
      </section>
    </>
  );
}
