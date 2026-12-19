import type { NextConfig } from "next";

// Set by `npm run dev:lan` so a phone on the same Wi-Fi can use the dev server.
const lanHosts = process.env.DEV_LAN_HOSTS?.split(",").filter(Boolean) ?? [];

const nextConfig: NextConfig = {
  allowedDevOrigins: lanHosts,
  devIndicators: false,
  // Lets the e2e server run next to `npm run dev` without sharing build output.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  sassOptions: {
    // Bootstrap 5.3 still uses @import and legacy color functions.
    quietDeps: true,
    silenceDeprecations: ["import", "global-builtin"],
    loadPaths: ["node_modules/bootstrap/scss"],
  },
  // PGlite loads its WASM/extension files from node_modules at runtime: don't bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
