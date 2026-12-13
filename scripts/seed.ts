import "dotenv/config";
import { db } from "../src/db";
import { sql } from "drizzle-orm";
import * as t from "../src/db/schema";

// All 47 municipalities + Tagbilaran City. Fees are STARTING VALUES — edit them in /admin/shipping.
const MUNICIPALITIES: [string, number][] = [
  ["Tagbilaran City", 60], ["Dauis", 70], ["Panglao", 80], ["Baclayon", 70], ["Alburquerque", 70], ["Corella", 70], ["Cortes", 70],
  ["Maribojoc", 80], ["Loay", 90], ["Loboc", 90], ["Sikatuna", 80], ["Balilihan", 90], ["Antequera", 90], ["Catigbian", 110],
  ["Sevilla", 110], ["Bilar", 110], ["Batuan", 110], ["Carmen", 120], ["Sagbayan", 110], ["San Isidro", 110], ["Calape", 90],
  ["Tubigon", 100], ["Clarin", 110], ["Inabanga", 120], ["Buenavista", 130], ["Getafe", 130], ["Talibon", 140], ["Trinidad", 140],
  ["San Miguel", 140], ["Bien Unido", 150], ["Ubay", 150], ["Mabini", 160], ["Alicia", 160], ["Pilar", 160], ["Candijay", 140],
  ["Anda", 160], ["Guindulman", 130], ["Duero", 120], ["Jagna", 120], ["Garcia Hernandez", 120], ["Valencia", 120], ["Dimiao", 110],
  ["Lila", 100], ["Loon", 90], ["Danao", 130], ["Dagohoy", 130], ["Pres. Carlos P. Garcia", 160], ["Sierra Bullones", 130],
];

async function main() {
  console.log("Seeding…");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(t.shirtTypes);
  if (n > 0) { console.log("Database already seeded — skipping (delete rows first to reseed)."); return; }
  await db.insert(t.shirtTypes).values([
    { name: "Classic Crew Tee", description: "Everyday round-neck cotton tee.", shape: "crew", basePrice: 280, sort: 1 },
    { name: "V-Neck Tee", description: "Softer, slightly dressier neckline.", shape: "vneck", basePrice: 300, sort: 2 },
    { name: "Long Sleeve Tee", description: "Full sleeves for cooler days.", shape: "longsleeve", basePrice: 380, sort: 3 },
  ]).onConflictDoNothing();
  await db.insert(t.shirtColors).values([
    ["White", "#ffffff"], ["Black", "#1a1a1a"], ["Forest Green", "#1f4d33"], ["Navy", "#1b2a49"], ["Maroon", "#7a1f2b"], ["Sand", "#e2d3b0"], ["Sky Blue", "#8ec5e8"], ["Sunny Yellow", "#f2c744"],
  ].map(([name, hex], i) => ({ name, hex, sort: i })));
  await db.insert(t.shirtSizes).values([["XS", 0], ["S", 0], ["M", 0], ["L", 0], ["XL", 20], ["2XL", 40], ["3XL", 60]].map(([name, priceAdjust], i) => ({ name: name as string, priceAdjust: priceAdjust as number, sort: i })));
  await db.insert(t.shirtMaterials).values([
    { name: "Cotton", priceAdjust: 0, sort: 1 }, { name: "Cotton–Poly Blend (dri-fit feel)", priceAdjust: 40, sort: 2 }, { name: "Premium Combed Cotton", priceAdjust: 70, sort: 3 },
  ]);
  await db.insert(t.designs).values([
    { title: "Chocolate Hills", slug: "chocolate-hills", imageUrl: "/designs/chocolate-hills.svg", price: 120, collection: "Bohol Landmarks", featured: true, description: "The famous hills at golden hour." },
    { title: "Tarsier Eyes", slug: "tarsier", imageUrl: "/designs/tarsier.svg", price: 120, collection: "Bohol Wildlife", featured: true },
    { title: "Loboc River", slug: "loboc-river", imageUrl: "/designs/loboc-river.svg", price: 100, collection: "Bohol Landmarks", featured: true },
    { title: "Panglao Sunset", slug: "panglao-sunset", imageUrl: "/designs/panglao-sunset.svg", price: 100, collection: "Island Life", featured: true },
    { title: "Baclayon Church", slug: "baclayon-church", imageUrl: "/designs/baclayon-church.svg", price: 100, collection: "Bohol Heritage" },
    { title: "Sandugo", slug: "sandugo", imageUrl: "/designs/sandugo.svg", price: 120, collection: "Bohol Heritage" },
    { title: "Boholano Ako", slug: "boholano-ako", imageUrl: "/designs/boholano-ako.svg", price: 80, collection: "Pride", featured: true },
  ]).onConflictDoNothing();
  await db.insert(t.locations).values(MUNICIPALITIES.map(([name, fee]) => ({ name, fee }))).onConflictDoNothing();
  console.log("Done.");
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
