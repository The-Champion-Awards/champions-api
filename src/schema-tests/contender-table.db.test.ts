import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();

// Integration tests: the contender table's two partial unique indexes, which
// the migration adds by hand. Foreign keys aren't retested here; other tables
// already cover them. Prisma error code P2002 is a unique-constraint violation.

const categories = {
  film: { name: 'Best Picture', searchType: 'media' },
  acting: { name: 'Best Actor', searchType: 'person' },
};

/**
 * Saves the rows a contender points at (a year, a movie's media row, and a
 * film or acting category) and returns their ids, ready to create a contender.
 */
async function createContenderData(kind: keyof typeof categories) {
  const mediaType = await prisma.mediaType.create({ data: { name: 'movie' } });
  const [year, category, media] = await Promise.all([
    prisma.year.create({ data: { year: 2026 } }),
    prisma.category.create({
      data: { ...categories[kind], userListSize: 10, bracketSize: 16, mediaTypeId: mediaType.id },
    }),
    prisma.media.create({ data: { mediaTypeId: mediaType.id } }),
  ]);
  return { yearId: year.id, categoryId: category.id, mediaId: media.id };
}

function createPerson(tmdbId: string, name: string) {
  return prisma.person.create({ data: { tmdbId, name } });
}

describe('contender table', () => {
  // A plain unique rule wouldn't catch this: Postgres treats two empty
  // person_ids as different values. contender_unique_film covers it.
  it('rejects the same film twice in a category and year', async () => {
    const contenderData = await createContenderData('film');
    await prisma.contender.create({ data: contenderData });

    await expect(prisma.contender.create({ data: contenderData })).rejects.toMatchObject({
      code: 'P2002',
    });
  });

  it('rejects the same actor in the same film twice in a category and year', async () => {
    const contenderData = await createContenderData('acting');
    const pitt = await createPerson('287', 'Brad Pitt');
    await prisma.contender.create({ data: { ...contenderData, personId: pitt.id } });

    await expect(
      prisma.contender.create({ data: { ...contenderData, personId: pitt.id } }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });

  // contender_unique_actor allows it because the person differs, and
  // contender_unique_film ignores rows that have a person. Without its
  // WHERE person_id IS NULL, Norton would be refused after Pitt.
  it('allows two actors from the same film in a category and year', async () => {
    const contenderData = await createContenderData('acting');
    const [pitt, norton] = await Promise.all([
      createPerson('287', 'Brad Pitt'),
      createPerson('819', 'Edward Norton'),
    ]);

    await prisma.contender.create({ data: { ...contenderData, personId: pitt.id } });
    await prisma.contender.create({ data: { ...contenderData, personId: norton.id } });

    expect(await prisma.contender.count()).toBe(2);
  });
});
