"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { cart, useCart } from "@/lib/cart";
import { CartThumb } from "@/components/CartThumb";
import { AREA_LABEL, peso } from "@/lib/constants";

type Q = { items: { unitPrice: number; lineTotal: number; breakdown: { label: string; amount: number }[] }[]; subtotal: number };

export default function CartPage() {
  const { items, ready } = useCart();
  const [q, setQ] = useState<Q | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!items.length) { setQ(null); return; }
    const ctl = new AbortController();
    fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: items.map((i) => i.input) }), signal: ctl.signal })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.error); setQ(d); setErr(""); })
      .catch((e) => { if (e.name !== "AbortError") { setQ(null); setErr(e.message); } });
    return () => ctl.abort();
  }, [items]);

  if (!ready) return <div className="mx-auto max-w-4xl px-4 py-16">Loading…</div>;
  if (!items.length) return (
    <div className="mx-auto max-w-md px-4 py-24 text-center"><h1 className="font-display text-3xl font-bold text-forest">Your cart is empty</h1>
      <p className="mt-2">Start with a ready-made design or create your own.</p>
      <div className="mt-6 flex justify-center gap-3"><Link href="/shop" className="btn btn-primary">Browse designs</Link><Link href="/studio?mode=ai" className="btn btn-ghost">AI studio</Link></div></div>);
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 lg:grid-cols-[1fr_320px]">
      <div>
        <h1 className="font-display text-3xl font-bold text-forest">Your cart</h1>
        <ul className="mt-6 space-y-4">
          {items.map((it, i) => (
            <li key={it.uid} className="card flex gap-4 p-4">
              <CartThumb item={{ ...it.view, placements: it.input.placements }} className="h-24 w-24 shrink-0 rounded-xl bg-sand" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold">{it.view.designTitle}</p>
                <p className="text-forest/70">{it.view.shirtName} · {it.view.colorName} · {it.view.sizeName}</p>
                <p className="text-forest/70">Print: {it.input.placements.map((p) => AREA_LABEL[p.area]).join(", ")}{it.input.handcrafted ? " · Handcrafted" : ""}</p>
                <div className="mt-2 flex items-center gap-2">
                  <button className="btn btn-ghost !px-2.5 !py-0.5" onClick={() => cart.setQty(it.uid, it.input.quantity - 1)} aria-label="Decrease">−</button>
                  <span className="w-6 text-center">{it.input.quantity}</span>
                  <button className="btn btn-ghost !px-2.5 !py-0.5" onClick={() => cart.setQty(it.uid, it.input.quantity + 1)} aria-label="Increase">+</button>
                  <button className="ml-3 text-clay underline" onClick={() => cart.remove(it.uid)}>Remove</button>
                </div>
              </div>
              <p className="font-semibold">{q?.items[i] ? peso(q.items[i].lineTotal) : "…"}</p>
            </li>))}
        </ul>
      </div>
      <aside className="card h-fit p-5">
        <h2 className="font-display text-xl font-bold text-forest">Summary</h2>
        {err ? <p role="alert" className="mt-3 text-sm text-red-700">{err}</p> : <>
          <p className="mt-3 flex justify-between"><span>Subtotal</span><b>{q ? peso(q.subtotal) : "…"}</b></p>
          <p className="mt-1 text-xs text-forest/60">Shipping is calculated at checkout from your Bohol municipality.</p></>}
        <Link href="/checkout" aria-disabled={!!err} className={`btn btn-primary mt-5 w-full ${err ? "pointer-events-none opacity-50" : ""}`}>Checkout</Link>
        <Link href="/studio" className="mt-3 block text-center text-sm underline">Add another shirt</Link>
      </aside>
    </div>
  );
}
