import { defineConfig } from "drizzle-kit";

// Read DATABASE_URL from the .env file, if there is one.
try {
  process.loadEnvFile();
} catch {}

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL is not set. Add it to your .env file before running npm run db:push.",
  );
}

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
