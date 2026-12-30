import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Every serverless instance opens its own connections, so use Prisma Postgres's
// pooler where there is one. Locally there is only DATABASE_URL.
const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

// Hot reloading would otherwise open a new connection pool on every change.
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
