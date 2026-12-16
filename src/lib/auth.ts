import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // `npm run dev:lan` (development only): also accept sign-ins from this PC's Wi-Fi address.
  trustedOrigins:
    process.env.NODE_ENV === "development"
      ? (process.env.DEV_LAN_HOSTS?.split(",").filter(Boolean) ?? []).map((h) => `http://${h}:3130`)
      : [],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
  user: {
    additionalFields: {
      // input: false → nobody can pick their own role or unblock themselves at sign-up.
      role: { type: "string", required: false, defaultValue: "player", input: false },
      isActive: { type: "boolean", required: false, defaultValue: true, input: false },
      phone: { type: "string", required: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        // Switched-off accounts can't sign in.
        before: async (s) => {
          const [u] = await db
            .select({ isActive: schema.user.isActive })
            .from(schema.user)
            .where(eq(schema.user.id, s.userId));
          if (u && !u.isActive) {
            throw new APIError("FORBIDDEN", { message: "This account has been switched off. Please contact the club." });
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
