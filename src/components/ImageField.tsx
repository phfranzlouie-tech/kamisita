"use client";
import { useState } from "react";
export function ImageField({ name, defaultValue, label = "Upload image" }: { name: string; defaultValue: string; label?: string }) {
  const [url, setUrl] = useState(defaultValue); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function up(f: File) {
    setBusy(true); setErr("");
    const fd = new FormData(); fd.set("file", f);
    const r = await fetch("/api/admin/upload", { method: "POST", body: fd }); const d = await r.json();
    if (r.ok) setUrl(d.url); else setErr(d.error); setBusy(false);
  }
  return (
    <div className="flex items-center gap-2">
      <input type="hidden" name={name} value={url} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url ? <img src={url} alt="" className="h-12 w-12 rounded-lg bg-sand object-contain" /> : <span className="grid h-12 w-12 place-items-center rounded-lg bg-sand text-xs">none</span>}
      <label className="cursor-pointer text-xs underline">{busy ? "Uploading…" : label}<input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => e.target.files?.[0] && up(e.target.files[0])} /></label>
      {err && <span className="text-xs text-red-700">{err}</span>}
    </div>
  );
}
