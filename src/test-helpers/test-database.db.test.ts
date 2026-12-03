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
});
