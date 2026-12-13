"use client";
import Link from "next/link";
import { useCart } from "@/lib/cart";

export function Header({ shopName }: { shopName: string }) {
  const { items, ready } = useCart();
  const count = ready ? items.reduce((n, i) => n + i.input.quantity, 0) : 0;
  return (
    <header className="sticky top-0 z-30 border-b border-forest/10 bg-cream/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-display text-xl font-bold text-forest">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-forest text-cream">⛰</span>{shopName}
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium sm:gap-3">
          <Link href="/shop" className="rounded-full px-3 py-2 hover:bg-sand">Designs</Link>
          <Link href="/studio?mode=ai" className="hidden rounded-full px-3 py-2 hover:bg-sand sm:block">AI Studio</Link>
          <Link href="/track" className="hidden rounded-full px-3 py-2 hover:bg-sand sm:block">Track order</Link>
          <Link href="/cart" className="btn btn-primary !px-4 !py-2">Cart{count > 0 && <span className="rounded-full bg-white/25 px-2 text-xs">{count}</span>}</Link>
        </nav>
      </div>
    </header>
  );
}
