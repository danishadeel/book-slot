// For tests only: an in-memory Postgres (PGlite) with the real migrations, so the real constraints are tested.
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { DB } from "@/db/client";

export async function createTestDb() {
  const pg = drizzle(new PGlite({ extensions: { btree_gist } }));
  await migrate(pg, { migrationsFolder: "./drizzle" });
  return pg as unknown as DB;
}
