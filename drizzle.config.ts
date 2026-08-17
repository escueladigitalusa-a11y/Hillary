import "dotenv/config";
import { defineConfig } from "drizzle-kit";

/**
 * Drizzle lee el esquema que ya existe en Postgres en vez de generarlo.
 * La fuente de verdad es supabase/migrations/*.sql — SQL puro, portable,
 * sin funciones propietarias. Drizzle solo produce los tipos de TypeScript.
 *
 *   npm run db:pull    introspecciona la base y regenera src/db/schema.ts
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/generated",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  schemaFilter: ["public"],
  verbose: true,
  strict: true,
});
