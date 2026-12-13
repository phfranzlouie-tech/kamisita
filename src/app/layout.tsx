import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces";
import "@fontsource-variable/inter";
import "./globals.css";
import { Header } from "@/components/Header";
import { getSettings } from "@/lib/settings";
import Link from "next/link";


export const metadata: Metadata = {
  title: { default: "Kamiseta Bohol — Custom T-shirts made in Bohol", template: "%s · Kamiseta Bohol" },
  description: "Buy Bohol-inspired T-shirts, design your own with AI, or upload your artwork. Delivered across Bohol.",
};
export const viewport: Viewport = { themeColor: "#1f4d33", width: "device-width", initialScale: 1 };
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let shopName = "Kamiseta Bohol", contact = "";
  try { const s = await getSettings(); shopName = s.shop_name || shopName; contact = s.shop_contact; } catch {}
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <Header shopName={shopName} />
        <main>{children}</main>
        <footer className="mt-20 bg-forest-deep text-cream/80">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3">
            <div><p className="font-display text-xl text-cream">{shopName}</p><p className="mt-2 text-sm">Proudly printed for Boholanos. Delivering to every municipality in Bohol.</p></div>
            <div className="text-sm"><p className="font-semibold text-cream">Shop</p><ul className="mt-2 space-y-1"><li><Link href="/shop">Ready-made designs</Link></li><li><Link href="/studio?mode=ai">AI design studio</Link></li><li><Link href="/studio?mode=upload">Upload your art</Link></li></ul></div>
            <div className="text-sm"><p className="font-semibold text-cream">Help</p><ul className="mt-2 space-y-1"><li><Link href="/track">Track an order</Link></li>{contact && <li>Contact: {contact}</li>}</ul></div>
          </div>
        </footer>
      </body>
    </html>
  );
}
