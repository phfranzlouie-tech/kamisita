"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, orders, orderEvents, settings } from "@/db";
import { checkCredentials, createSession, destroySession, requireAdmin } from "@/lib/auth";
import { RESOURCES, type ResourceKey } from "@/lib/admin-resources";
import { DEFAULT_SETTINGS } from "@/lib/settings";
import { STATUSES, type Status } from "@/lib/constants";

export async function login(_: string | null, fd: FormData) {
  await new Promise((r) => setTimeout(r, 600)); // slow down guessing
  if (!checkCredentials(String(fd.get("username") ?? ""), String(fd.get("password") ?? ""))) return "Wrong username or password.";
  await createSession(); redirect("/admin");
}
export async function logout() { await destroySession(); redirect("/admin/login"); }

function slugify(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Math.random().toString(36).slice(2, 6); }

export async function saveRow(resource: ResourceKey, fd: FormData) {
  await requireAdmin();
  const r = RESOURCES[resource]; if (!r) throw new Error("Unknown resource");
  const values: Record<string, unknown> = {};
  for (const f of r.fields) {
    const raw = fd.get(f.name);
    if (f.kind === "bool") values[f.name] = raw === "on";
    else if (f.kind === "number") values[f.name] = Math.max(0, Math.round(Number(raw) || 0));
    else values[f.name] = String(raw ?? "").trim();
  }
  if ("name" in values && !values.name) return;
  if ("title" in values && !values.title) return;
  if (resource === "designs" && !values.imageUrl) return;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = r.table as any;
  const id = Number(fd.get("id"));
  if (id) await db.update(table).set(values).where(eq(table.id, id));
  else {
    if (resource === "designs") values.slug = slugify(String(values.title));
    await db.insert(table).values(values);
  }
  revalidatePath("/", "layout");
}
export async function deleteRow(resource: ResourceKey, fd: FormData) {
  await requireAdmin();
  const r = RESOURCES[resource];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = r.table as any; const id = Number(fd.get("id"));
  try { await db.delete(table).where(eq(table.id, id)); }
  catch { if ("active" in table) await db.update(table).set({ active: false }).where(eq(table.id, id)); } // referenced by orders → hide instead
  revalidatePath("/", "layout");
}

export async function saveSettings(fd: FormData) {
  await requireAdmin();
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    let v = String(fd.get(key) ?? "").trim();
    if (key === "handcrafted_enabled" || key === "ai_enabled") v = fd.get(key) === "on" ? "true" : "false";
    await db.insert(settings).values({ key, value: v }).onConflictDoUpdate({ target: settings.key, set: { value: v } });
  }
  revalidatePath("/", "layout");
}

export async function setOrderStatus(id: number, fd: FormData) {
  await requireAdmin();
  const status = String(fd.get("status")) as Status; const message = String(fd.get("message") ?? "").trim();
  if (!STATUSES.includes(status)) return;
  const [o] = await db.select().from(orders).where(eq(orders.id, id)); if (!o) return;
  const production: Status[] = ["approved", "in_production", "ready_for_shipping", "shipped", "completed"];
  if (production.includes(status) && o.paymentStatus !== "verified") redirect(`/admin/orders/${id}?err=unpaid`);
  await db.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, id));
  await db.insert(orderEvents).values({ orderId: id, status, message: message || null });
  revalidatePath(`/admin/orders/${id}`); revalidatePath("/admin/orders");
}
export async function verifyPayment(id: number) {
  await requireAdmin();
  const [o] = await db.select().from(orders).where(eq(orders.id, id)); if (!o) return;
  const status: Status = o.status === "pending_payment" || o.status === "payment_verification" ? "pending_admin_review" : (o.status as Status);
  await db.update(orders).set({ paymentStatus: "verified", status, updatedAt: new Date() }).where(eq(orders.id, id));
  await db.insert(orderEvents).values({ orderId: id, status, message: "Payment verified. Thank you! Your order is now being reviewed." });
  revalidatePath(`/admin/orders/${id}`);
}
export async function rejectPayment(id: number, fd: FormData) {
  await requireAdmin();
  const reason = String(fd.get("message") ?? "").trim() || "We couldn't verify your payment. Please re-upload a clear receipt for the exact amount.";
  await db.update(orders).set({ paymentStatus: "rejected", status: "pending_payment", updatedAt: new Date() }).where(eq(orders.id, id));
  await db.insert(orderEvents).values({ orderId: id, status: "pending_payment", message: reason });
  revalidatePath(`/admin/orders/${id}`);
}
export async function saveAdminNote(id: number, fd: FormData) {
  await requireAdmin();
  await db.update(orders).set({ adminNote: String(fd.get("note") ?? "").slice(0, 2000) }).where(eq(orders.id, id));
  revalidatePath(`/admin/orders/${id}`);
}
