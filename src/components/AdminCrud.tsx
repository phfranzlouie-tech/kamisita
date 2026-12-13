import { asc } from "drizzle-orm";
import { db } from "@/db";
import { RESOURCES, type Field, type ResourceKey } from "@/lib/admin-resources";
import { saveRow, deleteRow } from "@/app/admin/actions";
import { ImageField } from "./ImageField";

function Cell({ f, v }: { f: Field; v: unknown }) {
  const common = { name: f.name, "aria-label": f.label };
  if (f.kind === "bool") return <label className="flex items-center gap-1 text-xs"><input type="checkbox" {...common} defaultChecked={v === undefined ? true : !!v} className="h-4 w-4 accent-forest" />{f.label}</label>;
  if (f.kind === "image") return <ImageField name={f.name} defaultValue={(v as string) ?? ""} />;
  if (f.kind === "color") return <input type="color" {...common} defaultValue={(v as string) ?? "#ffffff"} className="h-10 w-12 rounded border" />;
  if (f.kind === "select") return <select {...common} defaultValue={(v as string) ?? f.options![0]} className="input !py-2">{f.options!.map((o) => <option key={o}>{o}</option>)}</select>;
  if (f.kind === "number") return <input type="number" min={0} {...common} defaultValue={(v as number) ?? 0} placeholder={f.label} title={f.label} className="input !w-24 !py-2" />;
  return <input type="text" {...common} defaultValue={(v as string) ?? ""} placeholder={f.label} title={f.label} className="input !min-w-36 !py-2" />;
}

export async function AdminCrud({ resource, hint }: { resource: ResourceKey; hint?: string }) {
  const r = RESOURCES[resource];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows = (await db.select().from(r.table as any).orderBy(asc((r.table as any).id))) as Record<string, unknown>[];
  const save = saveRow.bind(null, resource), del = deleteRow.bind(null, resource);
  return (
    <section className="card p-5">
      <h2 className="font-display text-xl font-bold text-forest">{r.title}</h2>
      {hint && <p className="text-sm text-forest/70">{hint}</p>}
      <div className="mt-4 space-y-2">
        {rows.map((row) => (
          <form key={String(row.id)} action={save} className="flex flex-wrap items-center gap-2 rounded-xl bg-cream p-2">
            <input type="hidden" name="id" value={String(row.id)} />
            {r.fields.map((f) => <Cell key={f.name} f={f} v={row[f.name]} />)}
            <button className="btn btn-primary !px-4 !py-2 text-sm">Save</button>
            <button formAction={del} formNoValidate className="px-2 text-sm text-red-700 underline" aria-label={`Delete row ${row.id}`}>Delete</button>
          </form>))}
        {!rows.length && <p className="text-sm">Nothing here yet.</p>}
      </div>
      <form action={save} className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-forest/25 p-2">
        <span className="text-sm font-semibold text-forest">Add new:</span>
        {r.fields.map((f) => <Cell key={f.name} f={f} v={undefined} />)}
        <button className="btn btn-ghost !px-4 !py-2 text-sm">Add</button>
      </form>
    </section>
  );
}
