import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, orders, orderItems, orderEvents, assets } from "@/db";
import { AREA_LABEL, STATUSES, STATUS_LABEL, peso, type Status } from "@/lib/constants";
import { CartThumb } from "@/components/CartThumb";
import { setOrderStatus, verifyPayment, rejectPayment, saveAdminNote } from "../../../actions";

export default async function OrderAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ err?: string }> }) {
  const id = Number((await params).id); const { err } = await searchParams; if (!id) notFound();
  const [o] = await db.select().from(orders).where(eq(orders.id, id)); if (!o) notFound();
  const [items, events, receipt] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(asc(orderEvents.id)),
    o.receiptAssetId ? db.select().from(assets).where(eq(assets.id, o.receiptAssetId)).then((r) => r[0]) : Promise.resolve(undefined),
  ]);
  return (
    <div className="space-y-6">
      {err === "unpaid" && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">Verify the payment first — orders can't be approved or sent to production until it is.</p>}
      <div><h1 className="font-display text-3xl font-bold text-forest">{o.ref}</h1><p className="text-sm">{STATUS_LABEL[o.status as Status]} · Payment: <b>{o.paymentStatus}</b></p></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card space-y-1 p-5 text-sm"><h2 className="font-display text-xl font-bold text-forest">Customer</h2>
          <p><b>{o.fullName}</b> · {o.contact}</p><p>{o.address}, Brgy. {o.barangay}, {o.municipality}, {o.province}</p>
          {o.customerNote && <p className="mt-2 rounded-lg bg-sand p-2">Note: {o.customerNote}</p>}
          <p className="pt-2">Subtotal {peso(o.subtotal)} + shipping {peso(o.shippingFee)} = <b className="text-lg">{peso(o.total)}</b></p></section>
        <section className="card space-y-3 p-5 text-sm"><h2 className="font-display text-xl font-bold text-forest">Payment check</h2>
          <p>Customer must have paid exactly <b>{peso(o.total)}</b>. {o.paymentReference && <>Reference: <b>{o.paymentReference}</b></>}</p>
          {receipt ? <a href={receipt.url} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={receipt.url} alt="Payment receipt" className="max-h-72 rounded-lg ring-1 ring-forest/20" /></a> : <p className="text-forest/70">No receipt uploaded yet.</p>}
          <p className="text-xs text-forest/70">Compare against your GCash transaction history before verifying.</p>
          <div className="flex flex-wrap items-start gap-3">
            {o.paymentStatus !== "verified" && <form action={verifyPayment.bind(null, id)}><button className="btn btn-primary !py-2">✓ Payment verified</button></form>}
            <form action={rejectPayment.bind(null, id)} className="flex flex-1 gap-2"><input name="message" placeholder="Reason shown to customer (optional)" className="input !py-2" /><button className="btn btn-ghost !py-2 whitespace-nowrap">Reject</button></form></div></section>
      </div>
      <section className="card p-5"><h2 className="font-display text-xl font-bold text-forest">Items to print</h2>
        <ul className="mt-3 divide-y">{items.map((it) => (
          <li key={it.id} className="grid gap-4 py-4 text-sm sm:grid-cols-[160px_1fr]">
            <CartThumb item={{ designUrl: it.designUrl, designTitle: it.designTitle, shirtName: it.shirtTypeName, shape: it.shape, colorName: it.colorName, colorHex: it.colorHex, sizeName: it.sizeName, placements: it.placements }} className="w-40 rounded-xl bg-sand" />
            <div className="space-y-1"><p className="font-semibold">{it.designTitle} × {it.quantity} <span className="rounded-full bg-sand px-2 py-0.5 text-xs">{it.source}</span>{it.handcrafted && <span className="ml-1 rounded-full bg-sun px-2 py-0.5 text-xs">HANDCRAFTED REQUEST</span>}</p>
              <p>{it.shirtTypeName} · {it.colorName} · size {it.sizeName}{it.materialName ? ` · ${it.materialName}` : ""}</p>
              <p>Placements: {it.placements.map((p) => `${AREA_LABEL[p.area]} (centre ${Math.round(p.cx * 100)}%/${Math.round(p.cy * 100)}%, width ${Math.round(p.w * 100)}%)`).join("; ")}</p>
              {it.instructions && <p className="rounded-lg bg-sun/20 p-2">Instructions: {it.instructions}</p>}
              <a href={it.designUrl} target="_blank" rel="noreferrer" download className="text-clay underline">Open / download design file</a>
              <ul className="text-xs text-forest/70">{it.breakdown.map((b, i) => <li key={i}>{b.label}: {peso(b.amount)}</li>)}</ul><p>Line total: <b>{peso(it.unitPrice * it.quantity)}</b></p></div></li>))}</ul></section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5"><h2 className="font-display text-xl font-bold text-forest">Update status</h2>
          <form action={setOrderStatus.bind(null, id)} className="mt-3 space-y-3">
            <select name="status" defaultValue={o.status} className="input">{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</select>
            <textarea name="message" placeholder="Message to customer (shown on their tracking page)" className="input min-h-20" />
            <button className="btn btn-primary">Update & notify</button>
            {o.paymentStatus !== "verified" && <p className="text-xs text-forest/70">Orders can&apos;t move to Approved or later until payment is verified.</p>}</form></section>
        <section className="card p-5"><h2 className="font-display text-xl font-bold text-forest">Internal note</h2>
          <form action={saveAdminNote.bind(null, id)} className="mt-3 space-y-3"><textarea name="note" defaultValue={o.adminNote ?? ""} className="input min-h-24" /><button className="btn btn-ghost">Save note</button></form></section>
      </div>
      <section className="card p-5 text-sm"><h2 className="font-display text-xl font-bold text-forest">History</h2><ul className="mt-2 space-y-1">{events.map((e) => <li key={e.id}><b>{STATUS_LABEL[e.status as Status] ?? e.status}</b> — {e.message ?? "—"} <span className="text-forest/60">({e.createdAt.toLocaleString("en-PH", { timeZone: "Asia/Manila" })})</span></li>)}</ul></section>
    </div>
  );
}
