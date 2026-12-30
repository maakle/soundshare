import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { emailOTP, magicLink } from "better-auth/plugins";
import { db } from "./db";
import { sendCodeEmail, sendLinkEmail } from "./email";

const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;

export const googleEnabled = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

/**
 * Hosts this deployment answers on. Listed exactly rather than as
 * "*.vercel.app", which would also trust everyone else's Vercel projects.
 */
const allowedHosts = [
  process.env.BETTER_AUTH_URL && new URL(process.env.BETTER_AUTH_URL).host,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_URL,
  process.env.VERCEL ? undefined : "localhost:*",
].filter((host): host is string => Boolean(host));

const TEN_MINUTES = 60 * 10;
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export const auth = betterAuth({
  appName: "Soundshare",
  baseURL: {
    allowedHosts,
    protocol: process.env.VERCEL ? "https" : "auto",
  },
  database: prismaAdapter(db, { provider: "postgresql" }),
  session: { expiresIn: THIRTY_DAYS },
  // Serverless instances don't share memory, so count attempts in Postgres.
  rateLimit: { storage: "database" },
  socialProviders: googleEnabled
    ? {
        google: {
          clientId: GOOGLE_CLIENT_ID!,
          clientSecret: GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  plugins: [
    emailOTP({
      expiresIn: TEN_MINUTES,
      storeOTP: "hashed",
      sendVerificationOTP: ({ email, otp }) => sendCodeEmail(email, otp),
    }),
    magicLink({
      expiresIn: TEN_MINUTES,
      storeToken: "hashed",
      sendMagicLink: ({ email, url }) => sendLinkEmail(email, url),
    }),
    nextCookies(), // must stay last
  ],
});
