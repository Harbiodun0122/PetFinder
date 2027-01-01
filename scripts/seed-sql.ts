// Regenerates supabase/seed.sql from the sample data: npx tsx scripts/seed-sql.ts
import { writeFileSync } from "node:fs";
import { seedData } from "../src/lib/db/seed";

const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const lit = (v: unknown): string =>
  v === null ? "null" : typeof v === "number" || typeof v === "boolean" ? String(v)
  : Array.isArray(v) ? `array[${v.map(lit).join(",")}]::text[]` : `'${String(v).replace(/'/g, "''")}'`;

const { categories, breeds, pets } = seedData();
let sql = "-- SAMPLE listings. Delete them before you launch.\n";
for (const [table, rows] of [["categories", categories], ["breeds", breeds], ["pets", pets]] as const) {
  for (const row of rows) {
    const e = Object.entries(row);
    sql += `insert into ${table} (${e.map(([k]) => snake(k)).join(",")}) values (${e.map(([, v]) => lit(v)).join(",")});\n`;
  }
}
writeFileSync("supabase/seed.sql", sql);
