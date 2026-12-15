import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();

// Integration tests: the reference tables (category, app_config) as the
// migrations actually built them. Prisma error codes: P2002 is a
// unique-constraint violation, P2003 a foreign-key violation.

function createMovieType() {
  return prisma.mediaType.create({ data: { name: 'movie' } });
}

function categoryData(mediaTypeId: string) {
  return {
    name: 'Best Picture',
    userListSize: 10,
    bracketSize: 16,
    mediaTypeId,
    searchType: 'movie',
  };
}

describe('category table', () => {
  it('saves a category and reads it back with its media type', async () => {
    const movie = await createMovieType();
    const created = await prisma.category.create({ data: categoryData(movie.id) });

    const found = await prisma.category.findUniqueOrThrow({
      where: { id: created.id },
      include: { mediaType: true },
    });

    expect(found.mediaType.name).toBe('movie');
    expect(found.sortOrder).toBeNull();
  });

  it('rejects a media type that does not exist', async () => {
    const missingId = '00000000-0000-0000-0000-000000000000';

    await expect(prisma.category.create({ data: categoryData(missingId) })).rejects.toMatchObject({
      code: 'P2003',
    });
  });

  it('refuses to delete a media type that a category still uses', async () => {
    const movie = await createMovieType();
    await prisma.category.create({ data: categoryData(movie.id) });

    await expect(prisma.mediaType.delete({ where: { id: movie.id } })).rejects.toMatchObject({
      code: 'P2003',
    });
  });
});

describe('app_config table', () => {
  it('rejects a second row with the same key', async () => {
    await prisma.appConfig.create({ data: { key: 'min_app_version', value: '1.0.0' } });

    await expect(
      prisma.appConfig.create({ data: { key: 'min_app_version', value: '2.0.0' } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});
