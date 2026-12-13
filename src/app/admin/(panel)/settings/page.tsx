import { getSettings } from "@/lib/settings";
import { saveSettings } from "../../actions";
import { ImageField } from "@/components/ImageField";
const T = (n: string, l: string, v: string, type = "text") => <div key={n}><label className="label" htmlFor={n}>{l}</label><input id={n} name={n} type={type} defaultValue={v} className="input" /></div>;
export default async function Page() {
  const s = await getSettings();
  return (
    <form action={saveSettings} className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-forest">Settings & payment</h1>
      <section className="card grid gap-4 p-5 sm:grid-cols-2"><h2 className="font-display text-xl font-bold text-forest sm:col-span-2">Fees</h2>
        <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" name="handcrafted_enabled" defaultChecked={s.handcrafted_enabled === "true"} className="h-4 w-4 accent-forest" /> Offer the handcrafted design refinement add-on</label>
        {T("handcrafted_fee", "Handcrafted refinement fee (₱ per shirt)", s.handcrafted_fee, "number")}
        {T("custom_design_fee", "AI / uploaded design printing fee (₱ per shirt)", s.custom_design_fee, "number")}
        {T("extra_placement_fee", "Fee per extra print area (₱)", s.extra_placement_fee, "number")}</section>
      <section className="card grid gap-4 p-5 sm:grid-cols-2"><h2 className="font-display text-xl font-bold text-forest sm:col-span-2">QR payment</h2>
        <div className="sm:col-span-2"><span className="label">GCash (or bank) QR code image</span><ImageField name="gcash_qr_url" defaultValue={s.gcash_qr_url} label="Upload QR" /></div>
        {T("gcash_name", "Account name", s.gcash_name)}{T("gcash_number", "Account number", s.gcash_number)}</section>
      <section className="card grid gap-4 p-5 sm:grid-cols-2"><h2 className="font-display text-xl font-bold text-forest sm:col-span-2">AI generator</h2>
        <label className="flex items-center gap-2"><input type="checkbox" name="ai_enabled" defaultChecked={s.ai_enabled === "true"} className="h-4 w-4 accent-forest" /> AI generator enabled</label>
        {T("ai_hourly_limit", "Generations per visitor per hour", s.ai_hourly_limit, "number")}</section>
      <section className="card grid gap-4 p-5 sm:grid-cols-2"><h2 className="font-display text-xl font-bold text-forest sm:col-span-2">Shop</h2>
        {T("shop_name", "Shop name", s.shop_name)}{T("shop_contact", "Contact shown in footer", s.shop_contact)}</section>
      <button className="btn btn-primary">Save settings</button>
    </form>
  );
}
