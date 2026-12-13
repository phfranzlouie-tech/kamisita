import { AdminCrud } from "@/components/AdminCrud";
export default function Page() {
  return <div className="space-y-6"><h1 className="font-display text-3xl font-bold text-forest">Design catalog</h1>
    <AdminCrud resource="designs" hint="Upload a transparent PNG for the best print preview. Price is added on top of the shirt price." /></div>;
}
