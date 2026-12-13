import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

function make() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // Neon (Vercel Postgres) → serverless HTTP driver. Any other Postgres (local dev) → regular pg pool.
  if (/neon\.tech|neon\.build/.test(url)) return drizzleNeon(neon(url), { schema });
  return drizzlePg(new Pool({ connectionString: url, max: 5 }), { schema }) as unknown as ReturnType<typeof drizzleNeon<typeof schema>>;
}
let _db: ReturnType<typeof make> | null = null;
// Lazy so `next build` works without env vars.
export const db = new Proxy({} as ReturnType<typeof make>, {
  get(_t, prop) { _db ??= make(); return (_db as never)[prop]; },
});
export * from "./schema";
