import { PrismaPg } from '@prisma/adapter-pg';

import type { Config } from './config.js';
import { PrismaClient } from './generated/prisma/client.js';

/**
 * Builds the Prisma client that queries the database at `DATABASE_URL`.
 * Prisma 7 connects through a driver adapter; this one uses `pg`, Node's
 * standard Postgres driver.
 */
export function createPrismaClient(config: Pick<Config, 'DATABASE_URL'>): PrismaClient {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: config.DATABASE_URL }),
  });
}
