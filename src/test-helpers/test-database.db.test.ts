import { describe, expect, it } from 'vitest';

import { useTestDatabase } from './test-database.js';

const prisma = useTestDatabase();

// Integration tests against the real test database.
describe('useTestDatabase', () => {
  it('connects to the test database, never the dev one', async () => {
    const [row] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;

    expect(row?.name).toMatch(/_test$/);
  });

  // These two run in order: the first leaves a row behind, and the second
  // checks it was cleared.
  it('lets a test write rows', async () => {
    await prisma.year.create({ data: { year: 2026 } });

    expect(await prisma.year.count()).toBe(1);
  });

  it('starts each test with empty tables', async () => {
    expect(await prisma.year.count()).toBe(0);
  });

  // The same check for tables linked by a foreign key, which every table after
  // this will be. Postgres won't empty a table that other rows still point at
  // unless those rows go too; this guards against a cleanup that empties tables
  // one at a time. media_type and category are just the first linked pair.
  it('lets a test write rows linked by a foreign key', async () => {
    const movie = await prisma.mediaType.create({ data: { name: 'movie' } });
    await prisma.category.create({
      data: {
        name: 'Best Picture',
        userListSize: 10,
        bracketSize: 16,
        mediaTypeId: movie.id,
        searchType: 'movie',
      },
    });

    expect(await prisma.category.count()).toBe(1);
  });

  it('starts the next test with the linked tables empty too', async () => {
    expect(await prisma.mediaType.count()).toBe(0);
    expect(await prisma.category.count()).toBe(0);
  });
});
