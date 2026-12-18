import { execSync } from "node:child_process";

if (!process.env.VERCEL) {
  console.log("Skipping remote DB sync outside Vercel build.");
  process.exit(0);
}

const rawDatabaseUrl = process.env.DATABASE_URL ?? "";
const protocolMatch = rawDatabaseUrl.match(/^([a-z0-9+.-]+:)/i);
const protocolPrefix = protocolMatch ? protocolMatch[1] : "(missing)";
console.log(`Vercel DB sync detected DATABASE_URL protocol: ${protocolPrefix}`);

const childEnv = { ...process.env };

if (
  rawDatabaseUrl.startsWith("prisma+postgres://") &&
  process.env.POSTGRES_URL
) {
  console.warn(
    "Warning: DATABASE_URL starts with prisma+postgres://; using POSTGRES_URL for schema sync and seeding."
  );
  childEnv.DATABASE_URL = process.env.POSTGRES_URL;
}

if (!childEnv.DATABASE_URL) {
  console.error("Error: DATABASE_URL is not set during Vercel build.");
  process.exit(1);
}

execSync("npx prisma db push --skip-generate", {
  stdio: "inherit",
  env: childEnv,
});

execSync("npm run db:seed", {
  stdio: "inherit",
  env: childEnv,
});
