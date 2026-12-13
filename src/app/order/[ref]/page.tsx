import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, orders, orderItems, orderEvents } from "@/db";
import { getSettings } from "@/lib/settings";
import { AREA_LABEL, STATUS_LABEL, peso, type Status } from "@/lib/constants";
import { CartThumb } from "@/components/CartThumb";
import { ReceiptUploader } from "@/components/ReceiptUploader";

export const metadata = { title: "Your order", robots: { index: false } };
const PAY_LABEL: Record<string, string> = { unpaid: "Awaiting payment", submitted: "Receipt submitted — being verified", verified: "Paid — verified", rejected: "Payment could not be verified" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ ref }, { t }] = await Promise.all([params, searchParams]);
  const [o] = await db.select().from(orders).where(eq(orders.ref, ref));
  if (!o || !t || o.accessToken !== t) notFound();
  const [items, events, s] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, o.id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, o.id)).orderBy(asc(orderEvents.id)),
    getSettings(),
  ]);
  const needsPay = o.paymentStatus === "unpaid" || o.paymentStatus === "rejected";
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
      <div className="card bg-forest p-6 text-cream">
        <p className="text-sm opacity-80">Order reference</p>
        <h1 className="font-display text-3xl font-bold">{o.ref}</h1>
        <p className="mt-2 text-sm">Keep this page&apos;s link, or track later using your reference and mobile number.</p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm"><span className="rounded-full bg-white/15 px-3 py-1">{STATUS_LABEL[o.status as Status]}</span><span className="rounded-full bg-white/15 px-3 py-1">{PAY_LABEL[o.paymentStatus]}</span></div>
      </div>
      {needsPay && (
        <section className="card space-y-3 p-5">
          <h2 className="font-display text-xl font-bold text-forest">Complete your payment</h2>
          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            {s.gcash_qr_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.gcash_qr_url} alt="Payment QR" className="w-full rounded-xl ring-1 ring-forest/15" />}
            <div className="space-y-2 text-sm"><p>Send exactly <b className="text-2xl text-clay">{peso(o.total)}</b>{s.gcash_name && <> to <b>{s.gcash_name}</b> {s.gcash_number}</>}, then upload your receipt:</p>
              <ReceiptUploader refNo={o.ref} token={o.accessToken} /></div></div>
        </section>)}
      <section className="card p-5"><h2 className="font-display text-xl font-bold text-forest">Updates</h2>
        <ol className="mt-3 space-y-3 border-l-2 border-forest/15 pl-4">{[...events].reverse().map((e) => (
          <li key={e.id}><p className="text-sm font-semibold">{STATUS_LABEL[e.status as Status] ?? e.status}</p>{e.message && <p className="text-sm">{e.message}</p>}
            <p className="text-xs text-forest/60">{e.createdAt.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" })}</p></li>))}</ol></section>
      <section className="card p-5"><h2 className="font-display text-xl font-bold text-forest">Items</h2>
        <ul className="mt-3 divide-y">{items.map((it) => (
          <li key={it.id} className="flex gap-4 py-3 text-sm"><CartThumb item={{ designUrl: it.designUrl, designTitle: it.designTitle, shirtName: it.shirtTypeName, shape: it.shape, colorName: it.colorName, colorHex: it.colorHex, sizeName: it.sizeName, placements: it.placements }} className="h-20 w-20 shrink-0 rounded-lg bg-sand" />
            <div className="flex-1"><p className="font-semibold">{it.designTitle} × {it.quantity}</p><p>{it.shirtTypeName} · {it.colorName} · {it.sizeName}{it.materialName ? ` · ${it.materialName}` : ""}</p>
              <p>Print: {it.placements.map((p) => AREA_LABEL[p.area]).join(", ")}{it.handcrafted ? " · Handcrafted refinement" : ""}</p>{it.instructions && <p className="text-forest/70">“{it.instructions}”</p>}</div>
            <b>{peso(it.unitPrice * it.quantity)}</b></li>))}</ul>
        <div className="mt-3 space-y-1 border-t pt-3 text-sm"><p className="flex justify-between"><span>Subtotal</span><span>{peso(o.subtotal)}</span></p><p className="flex justify-between"><span>Shipping ({o.municipality})</span><span>{peso(o.shippingFee)}</span></p>
          <p className="flex justify-between text-lg font-bold text-forest"><span>{o.paymentStatus === "verified" ? "Total paid" : "Total due"}</span><span>{peso(o.total)}</span></p></div></section>
      <section className="card p-5 text-sm"><h2 className="font-display text-xl font-bold text-forest">Delivery</h2>
        <p className="mt-2">{o.fullName} · {o.contact}</p><p>{o.address}, Brgy. {o.barangay}, {o.municipality}, {o.province}</p></section>
    </div>
  );
}
