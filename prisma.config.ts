import { defineConfig } from "prisma/config";

// Em desenvolvimento local, tenta carregar .env se existir
if (process.env.NODE_ENV !== "production") {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("dotenv").config();
  } catch {
    // dotenv opcional
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  // DATABASE_URL vem do ambiente (Railway injeta automaticamente)
  // Undefined em build-time é ok — Prisma só precisa em migrate/query
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
