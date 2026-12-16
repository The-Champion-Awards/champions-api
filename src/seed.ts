import type { Prisma, PrismaClient } from './generated/prisma/client.js';

// The reference data the app needs to work: rows nobody creates through the
// app. Copied from Supabase on 2026-12-15 (`pg_dump --data-only`), ids
// included, so rows copied from Supabase later still link up. `created_at` is
// left to default to when the seed runs.

const MOVIE_ID = '2e3e20ee-feed-4747-a074-729956c474fe';
const TV_ID = '47279c5b-6edd-4f9f-b724-4657559fb644';

const years: Prisma.YearCreateManyInput[] = [
  { id: '8748db18-8bd3-493f-8240-02f6bb1b612c', year: 2026 },
];

// The client tells movie from TV by these names, so they must stay as is.
const mediaTypes: Prisma.MediaTypeCreateManyInput[] = [
  { id: MOVIE_ID, name: 'movie' },
  { id: TV_ID, name: 'tv' },
];

const categories: Prisma.CategoryCreateManyInput[] = [
  {
    id: '52c2ec77-f81f-4891-b473-48e5615d3335',
    name: 'Best Movie',
    userListSize: 10,
    bracketSize: 16,
    mediaTypeId: MOVIE_ID,
    sortOrder: 1,
    searchType: 'media',
  },
  {
    id: 'd2eb7cad-fd5f-4ff5-a38a-e275d47ef475',
    name: 'Best Movie Actor',
    userListSize: 5,
    bracketSize: 8,
    mediaTypeId: MOVIE_ID,
    sortOrder: 2,
    searchType: 'person',
  },
  {
    id: '9f37c234-3417-4e39-883f-11a26c6f6e25',
    name: 'Best TV Show',
    userListSize: 10,
    bracketSize: 16,
    mediaTypeId: TV_ID,
    sortOrder: 3,
    searchType: 'media',
  },
  {
    id: '787d02c3-44e6-482d-b723-4cd48ede3118',
    name: 'Best TV Actor',
    userListSize: 5,
    bracketSize: 8,
    mediaTypeId: TV_ID,
    sortOrder: 4,
    searchType: 'person',
  },
];

const appConfig: Prisma.AppConfigCreateManyInput[] = [
  { key: 'min_app_version', value: '1.0.0' },
  { key: 'ios_download_url', value: 'https://testflight.apple.com/join/DEkAy9gp' },
  {
    key: 'android_download_url',
    value:
      'https://github.com/The-Champion-Awards/releases/releases/latest/download/app-release.apk',
  },
  { key: 'ios_app_store_url', value: '' },
  { key: 'android_app_store_url', value: '' },
  { key: 'demo_video_url', value: 'demo.mp4' },
];

/**
 * Inserts the reference data into an empty database. Meant to run once per
 * database: on one that's already seeded, the first insert fails on a
 * duplicate id, and because everything runs in one transaction, nothing is
 * saved.
 */
export async function seed(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.year.createMany({ data: years });
    await tx.mediaType.createMany({ data: mediaTypes });
    // After media types: each category links to one.
    await tx.category.createMany({ data: categories });
    await tx.appConfig.createMany({ data: appConfig });
  });
}
