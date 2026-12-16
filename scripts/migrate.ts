import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import { createDb } from "../src/db/client";

async function main() {
  const db = createDb();
  const opts = { migrationsFolder: "./drizzle" };
  if (process.env.DATABASE_URL) await migratePostgres(db, opts);
  else await migratePglite(db as never, opts);
  console.log("✓ Migrations applied");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
