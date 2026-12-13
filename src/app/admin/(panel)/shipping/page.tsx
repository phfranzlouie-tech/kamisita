import { AdminCrud } from "@/components/AdminCrud";
export default function Page() {
  return <div className="space-y-6"><h1 className="font-display text-3xl font-bold text-forest">Shipping fees</h1>
    <AdminCrud resource="locations" hint="Customers see the fee for their municipality before paying. The starting fees are placeholders — set your real rates." /></div>;
}
