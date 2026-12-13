"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export function ReceiptUploader({ refNo, token }: { refNo: string; token: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function go(file: File) {
    setBusy(true); setErr("");
    try {
      const fd = new FormData(); fd.set("file", file); fd.set("kind", "receipt");
      const u = await fetch("/api/upload", { method: "POST", body: fd }); const ud = await u.json(); if (!u.ok) throw new Error(ud.error);
      const r = await fetch("/api/orders/receipt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ref: refNo, token, assetId: ud.assetId }) });
      const rd = await r.json(); if (!r.ok) throw new Error(rd.error);
      router.refresh();
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  }
  return <div><input type="file" accept="image/png,image/jpeg,image/webp" className="input" disabled={busy} onChange={(e) => e.target.files?.[0] && go(e.target.files[0])} />{err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}</div>;
}
