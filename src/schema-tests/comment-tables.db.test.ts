import { describe, expect, it } from 'vitest';

import { useTestDatabase } from '../test-helpers/test-database.js';

const prisma = useTestDatabase();

// Integration tests: the comment tables as the migration built them.
// Only what's new in this group; constraints already tested on other tables
// (enums, unique rules, ON DELETE CASCADE and SET NULL, a table linking to
// itself) aren't repeated.

describe('comments table', () => {
  // The cascade on parent_id follows the link to itself again and again:
  // deleting a comment deletes its replies, their replies, and so on, along
  // with every reaction and report on them.
  it('deletes the whole reply thread when a comment is deleted', async () => {
    const mediaType = await prisma.mediaType.create({ data: { name: 'movie' } });
    const [user, category] = await Promise.all([
      prisma.user.create({ data: { email: 'ada@example.com', passwordHash: 'not-a-real-hash' } }),
      prisma.category.create({
        data: {
          name: 'Best Picture',
          userListSize: 10,
          bracketSize: 16,
          mediaTypeId: mediaType.id,
          searchType: 'media',
        },
      }),
    ]);
    const commentData = { categoryId: category.id, year: 2026, userId: user.id };
    const topLevel = await prisma.comment.create({ data: { ...commentData, body: 'Great year' } });
    const reply = await prisma.comment.create({
      data: { ...commentData, body: 'Agreed', parentId: topLevel.id },
    });
    const replyToReply = await prisma.comment.create({
      data: { ...commentData, body: 'Same', parentId: reply.id },
    });
    await prisma.commentReaction.create({
      data: { commentId: replyToReply.id, userId: user.id, isLike: true },
    });
    await prisma.commentReport.create({
      data: { commentId: replyToReply.id, userId: user.id, reason: 'spam' },
    });

    await prisma.comment.delete({ where: { id: topLevel.id } });

    const counts = await Promise.all([
      prisma.comment.count(),
      prisma.commentReaction.count(),
      prisma.commentReport.count(),
    ]);
    expect(counts).toEqual([0, 0, 0]);
  });
});
