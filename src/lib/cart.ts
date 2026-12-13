"use client";
import { useSyncExternalStore } from "react";
import type { ItemInput } from "./pricing";
import type { Placement } from "@/db";

export type CartItem = {
  uid: string;
  input: Omit<ItemInput, "placements"> & { placements: Placement[] };
  view: { designUrl: string; designTitle: string; shirtName: string; shape: string; colorName: string; colorHex: string; sizeName: string };
};
const KEY = "kb_cart_v1";
let cache: CartItem[] | null = null;
const listeners = new Set<() => void>();
const EMPTY: CartItem[] = [];

function read(): CartItem[] {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { cache = []; }
  return cache!;
}
function write(items: CartItem[]) {
  cache = items;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  listeners.forEach((l) => l());
}
export const cart = {
  add(item: Omit<CartItem, "uid">) { write([...read(), { ...item, uid: crypto.randomUUID() }]); },
  remove(uid: string) { write(read().filter((i) => i.uid !== uid)); },
  setQty(uid: string, q: number) { write(read().map((i) => (i.uid === uid ? { ...i, input: { ...i.input, quantity: Math.min(100, Math.max(1, q)) } } : i))); },
  clear() { write([]); },
};
export function useCart(): { items: CartItem[]; ready: boolean } {
  const items = useSyncExternalStore(
    (cb) => { listeners.add(cb); const h = (e: StorageEvent) => { if (e.key === KEY) { cache = null; cb(); } }; window.addEventListener("storage", h); return () => { listeners.delete(cb); window.removeEventListener("storage", h); }; },
    read, () => EMPTY,
  );
  const ready = useSyncExternalStore(() => () => {}, () => true, () => false);
  return { items, ready };
}
