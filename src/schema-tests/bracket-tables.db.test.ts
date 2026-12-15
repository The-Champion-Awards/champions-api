import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();

// Integration tests: the bracket tables as the migration built them.
// Only what's new in this group; constraints already tested on other tables
// (foreign keys, ON DELETE RESTRICT, one-level cascades) aren't repeated.

/**
 * Builds a bracket with one round, one item, and a first-round match that
 * feeds into the final, plus one vote. Returns the bracket and the two matches.
 */
async function createBracket() {
  const mediaType = await prisma.mediaType.create({ data: { name: 'movie' } });
  const [user, category, year] = await Promise.all([
    prisma.user.create({
      data: {
        email: 'ada@example.com',
        passwordHash: 'not-a-real-hash',
        account: { create: {} },
      },
    }),
    prisma.category.create({
      data: {
        name: 'Best Picture',
        userListSize: 10,
        bracketSize: 16,
        mediaTypeId: mediaType.id,
        searchType: 'media',
      },
    }),
    prisma.year.create({ data: { year: 2026 } }),
  ]);
  const media = await prisma.media.create({ data: { mediaTypeId: mediaType.id } });
  const contender = await prisma.contender.create({
    data: { yearId: year.id, categoryId: category.id, mediaId: media.id },
  });

  const bracket = await prisma.bracket.create({
    data: { categoryId: category.id, yearId: year.id },
  });
  const round = await prisma.bracketRound.create({
    data: {
      bracketId: bracket.id,
      roundNumber: 1,
      startDate: new Date('2026-03-01T00:00:00Z'),
      endDate: new Date('2026-03-08T00:00:00Z'),
    },
  });
  const item = await prisma.bracketItem.create({
    data: { bracketId: bracket.id, contenderId: contender.id, seed: 1 },
  });
  const final = await prisma.bracketMatch.create({
    data: { bracketId: bracket.id, bracketRoundId: round.id },
  });
  const firstRound = await prisma.bracketMatch.create({
    data: {
      bracketId: bracket.id,
      bracketRoundId: round.id,
      parentMatchId: final.id,
      contender1Id: item.id,
      winnerId: item.id,
    },
  });
  await prisma.bracketVote.create({
    data: { bracketMatchId: firstRound.id, userId: user.id, votedForId: item.id },
  });

  return { bracket, final, firstRound };
}

describe('bracket table', () => {
  // Deleting a bracket deletes its items and its matches, but a match refuses
  // to let an item it names be deleted (ON DELETE RESTRICT). Postgres sorts
  // this out within the one delete, so the whole bracket goes.
  it('deletes its rounds, items, matches, and votes when the bracket is deleted', async () => {
    const { bracket } = await createBracket();

    await prisma.bracket.delete({ where: { id: bracket.id } });

    const counts = await Promise.all([
      prisma.bracketRound.count(),
      prisma.bracketItem.count(),
      prisma.bracketMatch.count(),
      prisma.bracketVote.count(),
    ]);
    expect(counts).toEqual([0, 0, 0, 0]);
  });
});

describe('bracket_match table', () => {
  // The first table that links to itself, and the first ON DELETE SET NULL:
  // deleting a match empties parent_match_id in the matches that fed into it,
  // instead of deleting them or refusing.
  it('clears parent_match_id when the parent match is deleted', async () => {
    const { final, firstRound } = await createBracket();

    await prisma.bracketMatch.delete({ where: { id: final.id } });

    const after = await prisma.bracketMatch.findUniqueOrThrow({ where: { id: firstRound.id } });
    expect(after.parentMatchId).toBeNull();
  });
});
