import { afterAll, beforeEach, inject } from 'vitest';

import { createPrismaClient } from '../db.js';
import type { PrismaClient } from '../generated/prisma/client.js';

/**
 * For database test files (`*.db.test.ts`). Call once at the top of the file:
 *
 *   const prisma = useTestDatabase();
 *
 * Returns a client for the test database, empties every table before each
 * test so no test sees another's rows, and disconnects after the file.
 */
export function useTestDatabase(): PrismaClient {
  const prisma = createPrismaClient({ DATABASE_URL: inject('testDatabaseUrl') });

  beforeEach(async () => {
    await truncateAllTables(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  return prisma;
}

/**
 * Deletes every row from every table, keeping the tables. Reads the table list
 * from Postgres, so new tables are covered without editing this. Skips
 * Prisma's record of applied migrations.
 */
async function truncateAllTables(prisma: PrismaClient): Promise<void> {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'
  `;
  if (tables.length === 0) return;

  const list = tables.map(({ tablename }) => `"public"."${tablename}"`).join(', ');
  // CASCADE also empties tables that reference these through foreign keys.
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} CASCADE`);
}
