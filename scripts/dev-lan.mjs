// `npm run dev:lan` — the dev server, reachable from a phone on the same Wi-Fi.
// Finds this machine's LAN addresses and passes them on as DEV_LAN_HOSTS, which
// next.config.ts (allowedDevOrigins) and the auth config (trustedOrigins) read.
import { spawn } from "node:child_process";
import { networkInterfaces } from "node:os";

const PORT = 3130;
const hosts = Object.values(networkInterfaces())
  .flat()
  .filter((a) => a && a.family === "IPv4" && !a.internal)
  .map((a) => a.address);

console.log("\nOpen the padel app on your phone (same Wi-Fi) at:");
for (const h of hosts) console.log(`  http://${h}:${PORT}`);
console.log("");

const child = spawn("npx", ["next", "dev", "-p", String(PORT)], {
  stdio: "inherit",
  shell: true,
  env: { ...process.env, DEV_LAN_HOSTS: hosts.join(",") },
});
child.on("exit", (code) => process.exit(code ?? 0));
