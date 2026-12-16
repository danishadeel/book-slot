// Shared by the Next.js app (via db/index.ts) and the CLI scripts (migrate/seed).
import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export const PGLITE_DIR = process.env.PGLITE_DIR ?? "./.data/pglite";

// DATABASE_URL set → real Postgres (production, Neon, Supabase…).
// Otherwise → embedded PGlite stored on disk, for zero-setup local dev.
export function createDb() {
  const url = process.env.DATABASE_URL;
  if (url) {
    return drizzlePostgres(postgres(url, { max: 10 }), { schema });
  }
  mkdirSync(PGLITE_DIR, { recursive: true });
  const client = new PGlite(PGLITE_DIR, { extensions: { btree_gist } });
  return drizzlePglite(client, { schema }) as unknown as ReturnType<typeof drizzlePostgres<typeof schema>>;
}

export type DB = ReturnType<typeof createDb>;
