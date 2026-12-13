"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Placement } from "@/db";
import { Editor, defaultPlacement } from "./Editor";
import { cart } from "@/lib/cart";
import { peso, AREAS } from "@/lib/constants";

type Type = { id: number; name: string; shape: string; basePrice: number; description: string };
type Color = { id: number; name: string; hex: string; priceAdjust: number };
type Opt = { id: number; name: string; priceAdjust: number };
type Design = { id: number; title: string; imageUrl: string; price: number; collection: string };
type Props = {
  types: Type[]; colors: Color[]; sizes: Opt[]; materials: Opt[]; designs: Design[];
  handcraftedEnabled: boolean; handcraftedFee: number; aiEnabled: boolean;
  initialMode: "catalog" | "ai" | "upload"; initialDesignId?: number;
};
type Chosen = { source: "catalog" | "ai" | "upload"; designId?: number; assetId?: number; url: string; title: string };
type Quote = { unitPrice: number; lineTotal: number; breakdown: { label: string; amount: number }[] };

async function post(url: string, body: BodyInit, json = false) {
  const res = await fetch(url, { method: "POST", body, headers: json ? { "Content-Type": "application/json" } : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

export function Studio(p: Props) {
  const router = useRouter();
  const [mode, setMode] = useState(p.initialMode);
  const init = p.designs.find((d) => d.id === p.initialDesignId);
  const [design, setDesign] = useState<Chosen | null>(init ? { source: "catalog", designId: init.id, url: init.imageUrl, title: init.title } : null);
  const [typeId, setTypeId] = useState(p.types[0]?.id);
  const [colorId, setColorId] = useState(p.colors[0]?.id);
  const [sizeId, setSizeId] = useState(p.sizes[Math.min(2, p.sizes.length - 1)]?.id);
  const [materialId, setMaterialId] = useState<number | null>(p.materials[0]?.id ?? null);
  const [placements, setPlacements] = useState<Placement[]>(init ? [defaultPlacement("front")] : []);
  const [active, setActive] = useState<(typeof AREAS)[number]>("front");
  const [instructions, setInstructions] = useState("");
  const [handcrafted, setHandcrafted] = useState(false);
  const [qty, setQty] = useState(1);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteErr, setQuoteErr] = useState("");
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [history, setHistory] = useState<Chosen[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const type = p.types.find((t) => t.id === typeId), color = p.colors.find((c) => c.id === colorId), size = p.sizes.find((s) => s.id === sizeId);
  const isCustom = design?.source === "ai" || design?.source === "upload";

  const pick = (d: Chosen) => {
    setDesign(d);
    setPlacements((cur) => (cur.length ? cur : [defaultPlacement("front")]));
    setActive("front");
  };
  const input = useMemo(() => design && typeId && colorId && sizeId && placements.length ? {
    source: design.source, designId: design.designId, assetId: design.assetId, shirtTypeId: typeId, colorId, sizeId,
    materialId, placements, instructions: instructions || undefined, handcrafted: isCustom && handcrafted, quantity: qty,
  } : null, [design, typeId, colorId, sizeId, materialId, placements, instructions, handcrafted, qty, isCustom]);

  // Live server-side price (debounced). The server is the source of truth.
  useEffect(() => {
    if (!input) { setQuote(null); return; }
    const t = setTimeout(async () => {
      try { const q = await post("/api/quote", JSON.stringify({ items: [input] }), true); setQuote(q.items[0]); setQuoteErr(""); }
      catch (e) { setQuote(null); setQuoteErr((e as Error).message); }
    }, 250);
    return () => clearTimeout(t);
  }, [input]);

  async function generate() {
    setBusy(true); setErr("");
    try {
      const r = await post("/api/ai", JSON.stringify({ prompt }), true);
      const d: Chosen = { source: "ai", assetId: r.assetId, url: r.url, title: "AI-generated design" };
      setHistory((h) => [d, ...h].slice(0, 8)); pick(d);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  async function upload(file: File) {
    setBusy(true); setErr("");
    try {
      const f = new FormData(); f.set("file", file); f.set("kind", "upload");
      const r = await post("/api/upload", f);
      pick({ source: "upload", assetId: r.assetId, url: r.url, title: "Your artwork" });
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  function addToCart(go: "cart" | "stay") {
    if (!input || !design || !type || !color || !size) return;
    cart.add({ input, view: { designUrl: design.url, designTitle: design.title, shirtName: type.name, shape: type.shape, colorName: color.name, colorHex: color.hex, sizeName: size.name } });
    if (go === "cart") router.push("/cart");
  }

  const tabs: [typeof mode, string][] = [["catalog", "Ready-made"], ["ai", "AI generator"], ["upload", "Upload art"]];
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="lg:sticky lg:top-20 lg:self-start">
        <Editor shape={type?.shape ?? "crew"} color={color?.hex ?? "#fff"} designUrl={design?.url} placements={placements} onChange={setPlacements} active={active} onActive={setActive} />
        <p className="mt-3 text-xs text-forest/60">Preview is a close guide. Final print colours and placement may vary slightly with fabric.</p>
      </div>

      <div className="space-y-7">
        <section>
          <h1 className="font-display text-3xl font-bold text-forest">Design your shirt</h1>
          <div role="tablist" className="mt-4 grid grid-cols-3 gap-1 rounded-full bg-sand p-1">
            {tabs.map(([m, l]) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(""); }}
              className={`rounded-full py-2 text-sm font-semibold transition ${mode === m ? "bg-forest text-cream shadow" : "text-forest"}`}>{l}</button>)}
          </div>

          {mode === "catalog" && (
            <div className="mt-4 grid max-h-72 grid-cols-3 gap-3 overflow-auto p-1 sm:grid-cols-4">
              {p.designs.map((d) => (
                <button key={d.id} onClick={() => pick({ source: "catalog", designId: d.id, url: d.imageUrl, title: d.title })}
                  className={`card overflow-hidden p-2 text-left ${design?.designId === d.id && design.source === "catalog" ? "ring-2 ring-clay" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.imageUrl} alt={d.title} className="aspect-square w-full object-contain" />
                  <span className="mt-1 block truncate text-xs font-medium">{d.title}</span>
                  <span className="text-xs text-clay">{d.price ? `+${peso(d.price)}` : "Included"}</span>
                </button>
              ))}
              {!p.designs.length && <p className="col-span-full text-sm">No designs yet.</p>}
            </div>
          )}

          {mode === "ai" && (
            <div className="mt-4">
              {!p.aiEnabled ? <p className="rounded-xl bg-sand p-4 text-sm">The AI generator is paused right now. Try a ready-made design or upload your own.</p> : <>
                <label className="label" htmlFor="prompt">Describe your design</label>
                <textarea id="prompt" className="input min-h-24" maxLength={400} value={prompt} onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. a smiling tarsier hugging a coconut tree at sunset, bold tropical style" />
                <div className="mt-2 flex items-center justify-between gap-3">
                  <span className="text-xs text-forest/60">Not happy? Edit the words and generate again — as many times as you like.</span>
                  <button className="btn btn-primary shrink-0" disabled={busy || prompt.trim().length < 4} onClick={generate}>{busy ? "Creating…" : design?.source === "ai" ? "Generate again" : "Generate"}</button>
                </div>
                {busy && <p className="mt-2 text-sm text-forest/70" aria-live="polite">Painting your design — this can take up to a minute.</p>}
                {history.length > 1 && <div className="mt-3 flex gap-2 overflow-auto"><span className="self-center text-xs">Earlier:</span>{history.map((h) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <button key={h.assetId} onClick={() => pick(h)} className="h-14 w-14 shrink-0 rounded-lg bg-sand p-1 ring-1 ring-forest/10"><img src={h.url} alt="Earlier version" className="h-full w-full object-contain" /></button>))}</div>}
              </>}
            </div>
          )}

          {mode === "upload" && (
            <div className="mt-4">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              <button className="flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-forest/30 bg-white p-8 text-forest hover:border-forest" onClick={() => fileRef.current?.click()} disabled={busy}>
                <span className="text-3xl" aria-hidden>⬆</span><span className="font-semibold">{busy ? "Uploading…" : design?.source === "upload" ? "Replace your artwork" : "Choose an image"}</span>
                <span className="text-xs text-forest/60">PNG (transparent works best), JPG or WebP · up to 5 MB</span>
              </button>
            </div>
          )}
          {err && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-800">{err}</p>}
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-display text-xl font-bold text-forest">Shirt options</h2>
          <div><span className="label">Style</span><div className="grid gap-2 sm:grid-cols-2">{p.types.map((t) => (
            <button key={t.id} onClick={() => setTypeId(t.id)} className={`rounded-xl p-3 text-left ring-1 ${typeId === t.id ? "bg-forest text-cream ring-forest" : "bg-white ring-forest/20"}`}>
              <span className="block font-semibold">{t.name}</span><span className="text-xs opacity-80">{peso(t.basePrice)}</span></button>))}</div></div>
          <div><span className="label">Color — {color?.name}</span><div className="flex flex-wrap gap-2">{p.colors.map((c) => (
            <button key={c.id} onClick={() => setColorId(c.id)} aria-label={c.name} title={c.name} style={{ background: c.hex }}
              className={`h-9 w-9 rounded-full ring-offset-2 ${colorId === c.id ? "ring-2 ring-clay" : "ring-1 ring-black/20"}`} />))}</div></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label" htmlFor="size">Size</label><select id="size" className="input" value={sizeId} onChange={(e) => setSizeId(+e.target.value)}>
              {p.sizes.map((s) => <option key={s.id} value={s.id}>{s.name}{s.priceAdjust ? ` (+${peso(s.priceAdjust)})` : ""}</option>)}</select></div>
            {p.materials.length > 0 && <div><label className="label" htmlFor="mat">Fabric</label><select id="mat" className="input" value={materialId ?? ""} onChange={(e) => setMaterialId(+e.target.value)}>
              {p.materials.map((m) => <option key={m.id} value={m.id}>{m.name}{m.priceAdjust ? ` (+${peso(m.priceAdjust)})` : ""}</option>)}</select></div>}
          </div>
        </section>

        <section className="card space-y-3 p-5">
          <label className="label" htmlFor="ins">Printing instructions (optional)</label>
          <textarea id="ins" className="input min-h-20" maxLength={1000} value={instructions} onChange={(e) => setInstructions(e.target.value)}
            placeholder="e.g. Small logo on the upper left chest. Keep the back plain." />
          {isCustom && p.handcraftedEnabled && (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-sun/20 p-3">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-forest" checked={handcrafted} onChange={(e) => setHandcrafted(e.target.checked)} />
              <span><b>Handcrafted refinement (+{peso(p.handcraftedFee)})</b><br /><span className="text-sm">Our artist polishes your design so it looks natural and professionally made, less &ldquo;AI&rdquo;.</span></span>
            </label>)}
          <div className="flex items-center gap-3"><span className="label !mb-0">Quantity</span>
            <button className="btn btn-ghost !px-3 !py-1" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease">−</button>
            <span className="w-8 text-center font-semibold">{qty}</span>
            <button className="btn btn-ghost !px-3 !py-1" onClick={() => setQty((q) => Math.min(100, q + 1))} aria-label="Increase">+</button></div>
        </section>

        <section className="card p-5">
          <h2 className="font-display text-xl font-bold text-forest">Price</h2>
          {quote ? <>
            <ul className="mt-3 space-y-1 text-sm">{quote.breakdown.map((b, i) => <li key={i} className="flex justify-between"><span>{b.label}</span><span>{peso(b.amount)}</span></li>)}</ul>
            <p className="mt-2 flex justify-between border-t pt-2 text-sm"><span>Each</span><b>{peso(quote.unitPrice)}</b></p>
            <p className="mt-1 flex justify-between text-lg font-bold text-forest"><span>Subtotal × {qty}</span><span>{peso(quote.lineTotal)}</span></p>
            <p className="mt-1 text-xs text-forest/60">Shipping is added at checkout based on your municipality.</p>
          </> : <p className="mt-2 text-sm text-forest/70">{quoteErr || "Choose a design to see your price."}</p>}
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button className="btn btn-primary" disabled={!quote} onClick={() => addToCart("cart")}>Add to cart & checkout</button>
            <button className="btn btn-ghost" disabled={!quote} onClick={() => { addToCart("stay"); setDesign(null); setPlacements([]); setInstructions(""); setHandcrafted(false); setQty(1); }}>Add & design another</button>
          </div>
        </section>
      </div>
    </div>
  );
}
