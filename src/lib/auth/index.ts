import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const auth = betterAuth({
  baseURL: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    customRules: {
      // Brute-force protection per IP; tune with AUTH_SIGNIN_LIMIT_PER_MIN for tests/demos.
      "/sign-in/email": { window: 60, max: env.AUTH_SIGNIN_LIMIT_PER_MIN },
      "/sign-up/email": { window: 60, max: Math.max(5, Math.ceil(env.AUTH_SIGNIN_LIMIT_PER_MIN / 2)) },
    },
  },
  user: {
    additionalFields: {
      // Never accepted from client input - only settable server-side.
      role: { type: "string", input: false, defaultValue: "USER" },
    },
  },
  advanced: {
    useSecureCookies: env.APP_URL.startsWith("https://"),
  },
  plugins: [nextCookies()],
});
