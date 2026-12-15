import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();

// Integration tests: the media tables as the migrations actually built them.
// Only what's new in this group; rules already tested on other tables
// (foreign keys, unique columns, ON DELETE RESTRICT) aren't repeated.
// Prisma error code P2003 is a foreign-key violation.

async function createMedia(mediaTypeName: string) {
  const mediaType = await prisma.mediaType.create({ data: { name: mediaTypeName } });
  return prisma.media.create({ data: { mediaTypeId: mediaType.id } });
}

function movieData(mediaId: string) {
  return {
    tmdbId: '550',
    title: 'Fight Club',
    releaseDate: new Date('1999-10-15'),
    mediaId,
  };
}

function tvSeasonData(mediaId: string) {
  return {
    mediaId,
    tmdbShowId: '1396',
    showName: 'Breaking Bad',
    tmdbId: '3572',
    seasonNumber: 1,
    airDate: new Date('2008-01-20'),
  };
}

describe('movie table', () => {
  it('stores release_date as the UTC day, with no time of day', async () => {
    const media = await createMedia('movie');
    const movie = await prisma.movie.create({
      data: { ...movieData(media.id), releaseDate: new Date('1999-10-15T18:30:00Z') },
    });

    // The time is dropped, and the date comes back as midnight UTC. Formatting
    // it in a US time zone would show the day before.
    expect(movie.releaseDate.toISOString()).toBe('1999-10-15T00:00:00.000Z');
  });
});

describe('tv_season table', () => {
  // Unlike the other links, Supabase gives this one no ON DELETE setting, so
  // Postgres's default (NO ACTION) applies; it still blocks the delete.
  it('refuses to delete media that a TV season still uses', async () => {
    const media = await createMedia('tv');
    await prisma.tvSeason.create({ data: tvSeasonData(media.id) });

    await expect(prisma.media.delete({ where: { id: media.id } })).rejects.toMatchObject({
      code: 'P2003',
    });
  });
});
