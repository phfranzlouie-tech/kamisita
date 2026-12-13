import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, orders, assets } from "@/db";
import { STATUS_LABEL, peso, type Status } from "@/lib/constants";

export default async function Dashboard() {
  const [counts, [rev], [ai], recent] = await Promise.all([
    db.select({ status: orders.status, n: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status),
    db.select({ v: sql<number>`coalesce(sum(total),0)::int` }).from(orders).where(eq(orders.paymentStatus, "verified")),
    db.select({ n: sql<number>`count(*)::int` }).from(assets).where(eq(assets.kind, "ai")),
    db.select().from(orders).orderBy(desc(orders.id)).limit(8),
  ]);
  const n = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const tiles: [string, string | number, string][] = [
    ["Payments to verify", n("payment_verification"), "/admin/orders?status=payment_verification"],
    ["Awaiting review", n("pending_admin_review"), "/admin/orders?status=pending_admin_review"],
    ["In production", n("in_production"), "/admin/orders?status=in_production"],
    ["Verified revenue", peso(rev.v), "/admin/orders"],
    ["AI designs made", ai.n, "/admin/customer-designs"],
  ];
  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-bold text-forest">Dashboard</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">{tiles.map(([l, v, h]) => <Link key={l} href={h} className="card p-4 hover:-translate-y-0.5 transition"><p className="text-xs text-forest/70">{l}</p><p className="mt-1 font-display text-2xl font-bold text-forest">{v}</p></Link>)}</div>
      <section className="card p-5"><h2 className="font-display text-xl font-bold text-forest">Latest orders</h2>
        <ul className="mt-3 divide-y text-sm">{recent.map((o) => <li key={o.id}><Link href={`/admin/orders/${o.id}`} className="flex flex-wrap justify-between gap-2 py-2 hover:bg-cream"><span className="font-medium">{o.ref} · {o.fullName}</span><span>{STATUS_LABEL[o.status as Status]} · {peso(o.total)}</span></Link></li>)}
          {!recent.length && <li className="py-2">No orders yet.</li>}</ul></section>
    </div>
  );
}
