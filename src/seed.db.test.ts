import { describe, expect, it } from 'vitest';

import { seed } from './seed.js';
import { useTestDatabase } from './test-helpers/test-database.js';

const prisma = useTestDatabase();

async function countRows() {
  return {
    years: await prisma.year.count(),
    mediaTypes: await prisma.mediaType.count(),
    categories: await prisma.category.count(),
    appConfig: await prisma.appConfig.count(),
  };
}

// Integration tests: the real seed against the real test database.
describe('seed', () => {
  // Catches the seed falling out of date with the schema: if a migration adds
  // a required column or a rule the seed's data breaks, this fails in CI.
  it('seeds an empty database', async () => {
    await seed(prisma);

    expect(await countRows()).toEqual({ years: 1, mediaTypes: 2, categories: 4, appConfig: 6 });
  });

  it('saves nothing when an insert fails', async () => {
    // Leave only the app config, the last thing the seed inserts. A second
    // run then gets through years, media types, and categories before failing
    // on app config; those first three inserts must be undone.
    await seed(prisma);
    await prisma.category.deleteMany();
    await prisma.mediaType.deleteMany();
    await prisma.year.deleteMany();

    // P2002 is Prisma's code for a unique-constraint violation.
    await expect(seed(prisma)).rejects.toMatchObject({ code: 'P2002' });

    expect(await countRows()).toEqual({ years: 0, mediaTypes: 0, categories: 0, appConfig: 6 });
  });
});
