import "server-only";
import { createDb, type DB } from "./client";

// Reuse one connection across hot reloads in dev.
const globalForDb = globalThis as unknown as { db?: DB };

function getDb(): DB {
  globalForDb.db ??= createDb();
  return globalForDb.db;
}

// Connect lazily on first query, not on import: build workers import this module but never query,
// and embedded PGlite only allows one process per data directory.
export const db = new Proxy({} as DB, {
  get(_, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
