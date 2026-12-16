import { type Config, loadConfig } from './config.js';
import { createPrismaClient } from './db.js';
import { createLogger } from './logger.js';
import { seed } from './seed.js';

// Runs the seed against the database at DATABASE_URL: `npm run db:seed`.
// Kept apart from seed.ts so tests can import seed() without running it.

// This uses console.error because the logger can't be built without valid config.
let config: Config;
try {
  config = loadConfig();
} catch (error) {
  // eslint-disable-next-line no-console -- no logger yet: it needs valid config
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const logger = createLogger(config);
const prisma = createPrismaClient(config);

try {
  await seed(prisma);
  logger.info('seeded the reference data');
} catch (error) {
  logger.error({ err: error }, 'seeding failed; nothing was saved');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
