import { asc, eq } from "drizzle-orm";
import { db, locations } from "@/db";
import { getSettings } from "@/lib/settings";
import { Checkout } from "@/components/Checkout";

export const metadata = { title: "Checkout" };
export default async function Page() {
  const [locs, s] = await Promise.all([db.select().from(locations).where(eq(locations.active, true)).orderBy(asc(locations.name)), getSettings()]);
  return <Checkout locations={locs.map((l) => ({ id: l.id, name: l.name, fee: l.fee }))} gcash={{ name: s.gcash_name, number: s.gcash_number, qr: s.gcash_qr_url }} />;
}
