import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "./generated/prisma/client.js";

const globalForPrisma = globalThis as unknown as {
  sagopyPrisma?: PrismaClient;
  sagopyPgPool?: Pool;
  sagopyPoolAttached?: boolean;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is required.");
  }

  const pool =
    globalForPrisma.sagopyPgPool ??
    new Pool({
      connectionString,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 30_000,
      max: process.env.VERCEL ? 3 : 10,
    });

  if (!globalForPrisma.sagopyPoolAttached && process.env.VERCEL) {
    attachDatabasePool(pool);
    globalForPrisma.sagopyPoolAttached = true;
  }

  globalForPrisma.sagopyPgPool = pool;

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

  globalForPrisma.sagopyPrisma = client;

  return client;
}

/**
 * Returns the lazily initialized singleton PrismaClient so importing `@sagopy/db`
 * in unit tests or build steps never throws before a DB query actually runs.
 */
export function getPrisma(): PrismaClient {
  if (!globalForPrisma.sagopyPrisma) {
    globalForPrisma.sagopyPrisma = createPrismaClient();
  }
  return globalForPrisma.sagopyPrisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrisma();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export async function disconnectDb(): Promise<void> {
  if (globalForPrisma.sagopyPrisma) {
    await globalForPrisma.sagopyPrisma.$disconnect();
    globalForPrisma.sagopyPrisma = undefined;
  }
  if (globalForPrisma.sagopyPgPool) {
    await globalForPrisma.sagopyPgPool.end();
    globalForPrisma.sagopyPgPool = undefined;
  }
}

export * from "./generated/prisma/client.js";
