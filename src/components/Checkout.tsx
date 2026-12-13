"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cart, useCart } from "@/lib/cart";
import { CartThumb } from "./CartThumb";
import { peso } from "@/lib/constants";

type Loc = { id: number; name: string; fee: number };
type Q = { items: { unitPrice: number; lineTotal: number; breakdown: { label: string; amount: number }[] }[]; subtotal: number; shipping: number | null; total: number };

export function Checkout({ locations, gcash }: { locations: Loc[]; gcash: { name: string; number: string; qr: string } }) {
  const router = useRouter();
  const { items, ready } = useCart();
  const [f, setF] = useState({ fullName: "", contact: "", locationId: 0, barangay: "", address: "", paymentReference: "", customerNote: "" });
  const [q, setQ] = useState<Q | null>(null);
  const [err, setErr] = useState("");
  const [receipt, setReceipt] = useState<{ id: number; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: k === "locationId" ? +e.target.value : e.target.value });

  useEffect(() => {
    if (!items.length) return;
    const ctl = new AbortController();
    fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl.signal,
      body: JSON.stringify({ items: items.map((i) => i.input), locationId: f.locationId || undefined }) })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error); setQ(d); setErr(""); })
      .catch((e) => e.name !== "AbortError" && setErr(e.message));
    return () => ctl.abort();
  }, [items, f.locationId]);

  async function uploadReceipt(file: File) {
    setBusy(true); setErr("");
    try {
      const fd = new FormData(); fd.set("file", file); fd.set("kind", "receipt");
      const r = await fetch("/api/upload", { method: "POST", body: fd }); const d = await r.json();
      if (!r.ok) throw new Error(d.error); setReceipt({ id: d.assetId, url: d.url });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!q || q.shipping == null) return setErr("Choose your municipality first.");
    setBusy(true); setErr("");
    try {
      const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        items: items.map((i) => i.input), ...f, receiptAssetId: receipt?.id, expectedTotal: q.total,
        paymentReference: f.paymentReference || undefined, customerNote: f.customerNote || undefined }) });
      const d = await r.json();
      if (!r.ok) { if (d.total) setQ({ ...q, total: d.total }); throw new Error(d.error); }
      cart.clear(); router.push(`/order/${d.ref}?t=${d.token}`);
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  if (!ready) return <div className="mx-auto max-w-4xl px-4 py-16">Loading…</div>;
  if (!items.length) return <div className="mx-auto max-w-md px-4 py-24 text-center"><p>Your cart is empty.</p><Link href="/shop" className="btn btn-primary mt-4">Browse designs</Link></div>;
  const total = q?.total;
  return (
    <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-bold text-forest">Checkout</h1>
        <section className="card space-y-4 p-5">
          <h2 className="font-display text-xl font-bold text-forest">1. Delivery in Bohol</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="n">Full name</label><input id="n" required minLength={2} className="input" autoComplete="name" value={f.fullName} onChange={set("fullName")} /></div>
            <div><label className="label" htmlFor="c">Mobile number</label><input id="c" required inputMode="tel" pattern="(\+?63|0)9\d{9}" title="e.g. 09171234567" className="input" autoComplete="tel" placeholder="09171234567" value={f.contact} onChange={set("contact")} /></div>
            <div><label className="label" htmlFor="p">Province</label><input id="p" className="input bg-sand" value="Bohol" readOnly /></div>
            <div><label className="label" htmlFor="m">Municipality / City</label>
              <select id="m" required className="input" value={f.locationId} onChange={set("locationId")}><option value={0} disabled>Select…</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name} — {peso(l.fee)}</option>)}</select></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="b">Barangay</label><input id="b" required minLength={2} className="input" value={f.barangay} onChange={set("barangay")} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="a">Complete address (street, purok, landmarks)</label><textarea id="a" required minLength={5} className="input min-h-20" value={f.address} onChange={set("address")} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="cn">Note to the shop (optional)</label><input id="cn" className="input" maxLength={500} value={f.customerNote} onChange={set("customerNote")} /></div>
          </div>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-display text-xl font-bold text-forest">2. Pay by QR</h2>
          {total == null || q?.shipping == null ? <p className="text-sm text-forest/70">Select your municipality to see your exact total and the payment QR.</p> : (
            <div className="grid gap-5 sm:grid-cols-[220px_1fr]">
              <div>{gcash.qr ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={gcash.qr} alt="Payment QR code" className="w-full rounded-xl ring-1 ring-forest/15" />
                : <p className="rounded-xl bg-sand p-4 text-sm">The shop hasn&apos;t set up its payment QR yet. Please contact the shop.</p>}</div>
              <div className="space-y-2 text-sm">
                <p>Scan with GCash or any QR-enabled banking app and send <b>exactly</b>:</p>
                <p className="font-display text-4xl font-bold text-clay">{peso(total)}</p>
                {(gcash.name || gcash.number) && <p>Account: <b>{gcash.name}</b> {gcash.number}</p>}
                <p className="rounded-lg bg-sun/25 p-3">Pay the exact amount shown. Your order is confirmed only after we verify the payment — uploading a screenshot does not mark it paid.</p>
              </div>
            </div>)}
          <div><label className="label">Upload your payment receipt (screenshot)</label>
            <input type="file" accept="image/png,image/jpeg,image/webp" className="input" disabled={busy} onChange={(e) => e.target.files?.[0] && uploadReceipt(e.target.files[0])} />
            {receipt && <p className="mt-2 text-sm text-forest">Receipt attached ✓</p>}</div>
          <div><label className="label" htmlFor="ref">GCash reference no. (optional)</label><input id="ref" className="input" maxLength={60} value={f.paymentReference} onChange={set("paymentReference")} /></div>
        </section>
      </div>

      <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-20">
        <h2 className="font-display text-xl font-bold text-forest">Order summary</h2>
        <ul className="space-y-3">{items.map((it, i) => (
          <li key={it.uid} className="flex gap-3 text-sm"><CartThumb item={{ ...it.view, placements: it.input.placements }} className="h-14 w-14 shrink-0 rounded-lg bg-sand" />
            <div className="flex-1"><p className="font-medium">{it.view.designTitle} × {it.input.quantity}</p><p className="text-xs text-forest/70">{it.view.shirtName}, {it.view.colorName}, {it.view.sizeName}</p>
              {q?.items[i] && <ul className="mt-1 text-xs text-forest/70">{q.items[i].breakdown.map((b, j) => <li key={j} className="flex justify-between"><span>{b.label}</span><span>{peso(b.amount)}</span></li>)}</ul>}</div>
            <b>{q?.items[i] ? peso(q.items[i].lineTotal) : ""}</b></li>))}</ul>
        <div className="space-y-1 border-t pt-3 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span>{q ? peso(q.subtotal) : "…"}</span></p>
          <p className="flex justify-between"><span>Shipping</span><span>{q?.shipping != null ? peso(q.shipping) : "Select municipality"}</span></p>
          <p className="flex justify-between pt-1 text-xl font-bold text-forest"><span>Total</span><span>{q?.shipping != null ? peso(q.total) : "—"}</span></p></div>
        {err && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{err}</p>}
        <button className="btn btn-primary w-full" disabled={busy || q?.shipping == null || !receipt}>{busy ? "Please wait…" : "Submit order for verification"}</button>
        {!receipt && <p className="text-xs text-forest/60">Upload your receipt after paying to submit. You can also place the order first and send the receipt later from your order page.</p>}
        {!receipt && <button type="button" className="w-full text-sm underline" disabled={busy || q?.shipping == null} onClick={(e) => { (e.currentTarget.form as HTMLFormElement).requestSubmit(); }}>Place order, pay later</button>}
      </aside>
    </form>
  );
}
