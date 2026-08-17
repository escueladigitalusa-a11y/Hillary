import { readFileSync } from "node:fs";
import { parse, loadModule } from "libpg-query";

await loadModule();
const files = ["supabase/migrations/20260817000100_schema.sql", "supabase/seed.sql"];

let bad = 0;
for (const f of files) {
  try {
    const r = await parse(readFileSync(f, "utf8"));
    console.log(`OK    ${f} — ${(r?.stmts ?? []).length} sentencias`);
  } catch (e) {
    bad++;
    console.log(`FALLA ${f}\n      ${e.message}`);
  }
}
process.exit(bad ? 1 : 0);
