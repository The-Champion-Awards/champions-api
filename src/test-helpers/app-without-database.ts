import type { Express } from 'express';
import { type Logger, pino } from 'pino';

import { createApp } from '../app.js';
import { createPrismaClient } from '../db.js';

/**
 * The real app for tests that never reach the database. Prisma only connects
 * on its first query, so this address is never used; a test that does run a
 * query gets a 500.
 */
export function appWithoutDatabase(logger: Logger = pino({ level: 'silent' })): Express {
  return createApp(logger, createPrismaClient({ DATABASE_URL: 'postgres://localhost:1/unused' }));
}
