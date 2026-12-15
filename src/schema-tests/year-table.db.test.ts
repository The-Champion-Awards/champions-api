import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();

// Integration tests: the year table as the migrations actually built it.
describe('year table', () => {
  it('saves the year and fills in id and created_at', async () => {
    const year = await prisma.year.create({ data: { year: 2026 } });

    expect(year.year).toBe(2026);
    expect(year.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(year.createdAt).toBeInstanceOf(Date);
  });

  it('rejects a second row for the same year', async () => {
    await prisma.year.create({ data: { year: 2026 } });

    // P2002 is Prisma's code for a unique-constraint violation.
    await expect(prisma.year.create({ data: { year: 2026 } })).rejects.toMatchObject({
      code: 'P2002',
    });
  });
});
