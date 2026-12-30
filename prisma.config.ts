import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // Migrations need the direct connection, not DATABASE_URL_POOLED. The empty
    // fallback lets `prisma generate` run without a database.
    url: process.env.DATABASE_URL ?? "",
  },
});
