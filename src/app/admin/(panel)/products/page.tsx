import { AdminCrud } from "@/components/AdminCrud";
export default function Page() {
  return <div className="space-y-6"><h1 className="font-display text-3xl font-bold text-forest">Shirts & prices</h1>
    <AdminCrud resource="types" hint="Base price is the starting price of every shirt of this type. Inactive items disappear from the storefront." />
    <AdminCrud resource="colors" hint="“+₱” is an optional surcharge for that colour." />
    <AdminCrud resource="sizes" hint="e.g. +₱20 for XL." /><AdminCrud resource="materials" /></div>;
}
