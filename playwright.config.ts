import { defineConfig } from "@playwright/test";

// The e2e server has its own port, database (./.data/e2e, reseeded at start) and build folder,
// so it never touches `npm run dev` or your demo data.
const PORT = 3134;
const BASE = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1, // one shared database
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    baseURL: BASE,
    // PW_CHANNEL=msedge or chrome uses an installed browser. Unset: Playwright's own (`npx playwright install chromium`).
    channel: process.env.PW_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run db:reset && npx next dev -p ${PORT}`,
    url: `${BASE}/login`,
    timeout: 240_000,
    env: { DATABASE_URL: "", PGLITE_DIR: "./.data/e2e", NEXT_DIST_DIR: ".next-e2e", BETTER_AUTH_URL: BASE },
  },
});
