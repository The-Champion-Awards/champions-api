import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();

// Integration tests: the user and list tables as the migration built them.
// Only what's new in this group; constraints already tested on other tables
// (foreign keys, unique columns, ON DELETE RESTRICT) aren't repeated.

/** Saves a user's list with one ranked pick in it, and returns the list. */
async function createListWithItem() {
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
  return prisma.userList.create({
    data: {
      userId: user.id,
      categoryId: category.id,
      yearId: year.id,
      items: { create: { contenderId: contender.id, rank: 1 } },
    },
  });
}

describe('accounts table', () => {
  // Two cascades in a row: account → its lists → their items. Supabase's
  // delete_account relies on this to remove a user's lists.
  it("deletes the user's lists and their items when the account is deleted", async () => {
    const list = await createListWithItem();

    await prisma.account.delete({ where: { userId: list.userId } });

    expect(await prisma.userList.count()).toBe(0);
    expect(await prisma.userListItem.count()).toBe(0);
  });
});

describe('user_list table', () => {
  // The first ON DELETE CASCADE in the schema: deleting a list deletes its
  // items with it, instead of refusing like RESTRICT.
  it('deletes its items when the list is deleted', async () => {
    const list = await createListWithItem();

    await prisma.userList.delete({ where: { id: list.id } });

    expect(await prisma.userListItem.count()).toBe(0);
  });
});
