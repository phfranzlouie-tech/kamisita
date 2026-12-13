import { createHash } from "node:crypto";
import { headers } from "next/headers";
export async function clientHash() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  return createHash("sha256").update(ip + (process.env.SESSION_SECRET ?? "")).digest("hex").slice(0, 24);
}
