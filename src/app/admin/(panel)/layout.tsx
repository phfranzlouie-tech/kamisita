import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";
export const metadata = { title: "Admin", robots: { index: false, follow: false } };
const NAV = [["/admin", "Dashboard"], ["/admin/orders", "Orders"], ["/admin/customer-designs", "Customer designs"], ["/admin/products", "Shirts & prices"], ["/admin/designs", "Design catalog"], ["/admin/shipping", "Shipping fees"], ["/admin/settings", "Settings & payment"]];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <nav className="mb-6 flex flex-wrap items-center gap-1 rounded-full bg-forest p-1.5 text-sm text-cream">
        {NAV.map(([h, l]) => <Link key={h} href={h} className="rounded-full px-3.5 py-1.5 hover:bg-white/15">{l}</Link>)}
        <form action={logout} className="ml-auto"><button className="rounded-full px-3.5 py-1.5 hover:bg-white/15">Sign out</button></form>
      </nav>
      {children}
    </div>
  );
}
