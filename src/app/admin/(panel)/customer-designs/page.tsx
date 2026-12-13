import { desc, inArray } from "drizzle-orm";
import { db, assets } from "@/db";

export default async function Page() {
  const rows = await db.select().from(assets).where(inArray(assets.kind, ["ai", "upload"])).orderBy(desc(assets.id)).limit(120);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold text-forest">Customer designs</h1>
      <p className="text-sm text-forest/70">Every AI-generated image and uploaded artwork. Placement, instructions and handcrafted requests are shown inside each order.</p>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{rows.map((a) => (
        <a key={a.id} href={a.url} target="_blank" rel="noreferrer" className="card overflow-hidden"><div className="weave bg-sand p-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={a.url} alt="" loading="lazy" className="aspect-square w-full object-contain" /></div>
          <div className="p-3 text-xs"><span className="rounded-full bg-sand px-2 py-0.5">{a.kind}</span><p className="mt-1 line-clamp-3">{a.prompt}</p><p className="mt-1 text-forest/60">{a.createdAt.toLocaleString("en-PH", { timeZone: "Asia/Manila" })}</p></div></a>))}
        {!rows.length && <p>No customer designs yet.</p>}</div>
    </div>
  );
}
