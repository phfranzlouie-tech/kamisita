import { db, settings } from "@/db";

export const DEFAULT_SETTINGS = {
  handcrafted_enabled: "true",
  handcrafted_fee: "99",
  custom_design_fee: "50",   // charged on AI / uploaded designs
  extra_placement_fee: "30", // each print area beyond the first
  ai_enabled: "true",
  ai_hourly_limit: "8",      // generations per visitor per hour
  gcash_name: "",
  gcash_number: "",
  gcash_qr_url: "",
  shop_name: "Kamiseta Bohol",
  shop_contact: "",
} as const;
export type SettingKey = keyof typeof DEFAULT_SETTINGS;

export async function getSettings() {
  const rows = await db.select().from(settings);
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const r of rows) map[r.key] = r.value;
  return map as Record<SettingKey, string>;
}
export const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));
