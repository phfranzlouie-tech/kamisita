"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function Track() {
  const router = useRouter(); const [ref, setRef] = useState(""); const [contact, setContact] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    const r = await fetch("/api/orders/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref, contact }) });
    const d = await r.json(); if (!r.ok) { setErr(d.error); setBusy(false); return; }
    router.push(`/order/${d.ref}?t=${d.token}`);
  }
  return (
    <form onSubmit={go} className="mx-auto max-w-md space-y-4 px-4 py-16">
      <h1 className="font-display text-3xl font-bold text-forest">Track your order</h1>
      <div><label className="label" htmlFor="r">Order reference</label><input id="r" required className="input" placeholder="KB-261213-A1B2C3" value={ref} onChange={(e) => setRef(e.target.value)} /></div>
      <div><label className="label" htmlFor="c">Mobile number used on the order</label><input id="c" required inputMode="tel" className="input" value={contact} onChange={(e) => setContact(e.target.value)} /></div>
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Checking…" : "Find my order"}</button>
    </form>
  );
}
