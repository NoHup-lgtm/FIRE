import { defineConfig } from "prisma/config";

// Em produção (Railway), DATABASE_URL vem como variável de ambiente do sistema.
// Em desenvolvimento local, carrega do .env se existir.
if (process.env.NODE_ENV !== "production") {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require("dotenv").config();
  } catch {
    // dotenv opcional em dev
  }
}

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "DATABASE_URL não definida. " +
    "Em produção: configure a variável de ambiente no Railway. " +
    "Em dev: adicione DATABASE_URL no .env"
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url,
  },
});
