import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, orders } from "@/db";
import { STATUSES, STATUS_LABEL, peso, type Status } from "@/lib/constants";

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const valid = STATUSES.includes(status as Status);
  const rows = await (valid ? db.select().from(orders).where(eq(orders.status, status!)) : db.select().from(orders)).orderBy(desc(orders.id)).limit(200);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl font-bold text-forest">Orders</h1>
      <div className="flex flex-wrap gap-2 text-sm"><Link href="/admin/orders" className={`rounded-full px-3 py-1 ${!valid ? "bg-forest text-cream" : "bg-white ring-1 ring-forest/20"}`}>All</Link>
        {STATUSES.map((s) => <Link key={s} href={`/admin/orders?status=${s}`} className={`rounded-full px-3 py-1 ${status === s ? "bg-forest text-cream" : "bg-white ring-1 ring-forest/20"}`}>{STATUS_LABEL[s]}</Link>)}</div>
      <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-sand text-xs uppercase"><tr><th className="p-3">Ref</th><th>Customer</th><th>Municipality</th><th>Total</th><th>Payment</th><th>Status</th><th>Placed</th></tr></thead>
        <tbody>{rows.map((o) => <tr key={o.id} className="border-t hover:bg-cream"><td className="p-3"><Link className="font-semibold text-clay underline" href={`/admin/orders/${o.id}`}>{o.ref}</Link></td><td>{o.fullName}</td><td>{o.municipality}</td><td>{peso(o.total)}</td><td>{o.paymentStatus}</td><td>{STATUS_LABEL[o.status as Status]}</td><td>{o.createdAt.toLocaleDateString("en-PH", { timeZone: "Asia/Manila" })}</td></tr>)}
          {!rows.length && <tr><td className="p-4" colSpan={7}>No orders.</td></tr>}</tbody></table></div>
    </div>
  );
}
