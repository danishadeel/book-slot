import { defineConfig } from "drizzle-kit";

// Only used for `drizzle-kit generate` (SQL migration files).
// Migrations are applied by scripts/migrate.ts for both PGlite and Postgres.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});
